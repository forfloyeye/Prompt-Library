import { createRequire } from 'node:module'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { extractAudio, extractFrames } from '../server/video.mjs'

const require = createRequire(import.meta.url)
const ffmpeg = require('ffmpeg-static')
const directories: string[] = []
const fixture = () => {
  const directory = mkdtempSync(path.join(tmpdir(), 'prompt-library-video-'))
  directories.push(directory)
  const videoPath = path.join(directory, 'fixture.mp4')
  const result = spawnSync(ffmpeg, ['-y', '-f', 'lavfi', '-i', 'testsrc2=size=320x240:rate=24', '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=16000', '-t', '7', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', videoPath], { encoding: 'utf8' })
  if (result.status !== 0) throw new Error(result.stderr)
  return { directory, videoPath }
}

afterEach(() => directories.splice(0).forEach((directory) => rmSync(directory, { recursive: true, force: true })))

describe('local video processing', () => {
  it('extracts bounded timestamped JPEG frames and an audio track', async () => {
    const { directory, videoPath } = fixture()
    const frames = await extractFrames(videoPath, path.join(directory, 'frames'), { interval: 3, maxFrames: 3 })
    expect(frames).toHaveLength(3)
    expect(frames.map((frame) => frame.timestamp)).toEqual([0, 3, 6])
    expect(frames.every((frame) => existsSync(frame.path))).toBe(true)
    const audioPath = await extractAudio(videoPath, path.join(directory, 'audio.mp3'))
    expect(existsSync(audioPath)).toBe(true)
  }, 30000)
})
