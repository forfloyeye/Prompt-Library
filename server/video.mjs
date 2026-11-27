import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import ffmpegPath from 'ffmpeg-static'

export function resolveFfmpegPath(value) {
  return value ? String(value).replace(/app\.asar(?!\.unpacked)/, 'app.asar.unpacked') : value
}

function runFfmpeg(args) {
  return new Promise((resolve, reject) => {
    const executable = resolveFfmpegPath(ffmpegPath)
    if (!executable) return reject(new Error('未找到本地 FFmpeg，请重新安装应用依赖'))
    const child = spawn(executable, args, { windowsHide: true })
    let stderr = ''
    child.stderr.on('data', (chunk) => { stderr = `${stderr}${chunk}`.slice(-12000) })
    child.on('error', reject)
    child.on('close', (code) => {
      if (code === 0) return resolve()
      const detail = stderr.trim().split('\n').slice(-4).join(' ')
      reject(new Error(`视频处理失败（FFmpeg ${code}）：${detail}`))
    })
  })
}

export async function extractFrames(videoPath, outputDir, { interval = 3, maxFrames = 10 } = {}) {
  fs.mkdirSync(outputDir, { recursive: true })
  const outputPattern = path.join(outputDir, 'frame-%03d.jpg')
  await runFfmpeg([
    '-y', '-i', videoPath,
    '-vf', `select='isnan(prev_selected_t)+gte(t-prev_selected_t,${interval})',scale='min(768,iw)':-2`,
    '-fps_mode', 'vfr',
    '-frames:v', String(maxFrames),
    '-q:v', '3', outputPattern,
  ])
  return fs.readdirSync(outputDir)
    .filter((filename) => /^frame-\d+\.jpg$/.test(filename))
    .sort()
    .map((filename, index) => ({
      path: path.join(outputDir, filename),
      filename,
      timestamp: index * interval,
    }))
}

export async function extractAudio(videoPath, outputPath) {
  fs.mkdirSync(path.dirname(outputPath), { recursive: true })
  await runFfmpeg(['-y', '-i', videoPath, '-vn', '-ac', '1', '-ar', '16000', '-b:a', '48k', outputPath])
  return outputPath
}
