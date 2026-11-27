import { createRequire } from 'node:module'
import { mkdtempSync, rmSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { analyzeWorkspace } from '../server/ai.mjs'

const require = createRequire(import.meta.url)
const ffmpeg = require('ffmpeg-static')
const directories: string[] = []

afterEach(() => directories.splice(0).forEach((directory) => rmSync(directory, { recursive: true, force: true })))

describe('analyzeWorkspace', () => {
  it('combines real extracted frames with structured analysis and three prompt sets', async () => {
    const directory = mkdtempSync(path.join(tmpdir(), 'prompt-library-ai-'))
    directories.push(directory)
    const videoPath = path.join(directory, 'fixture.mp4')
    const generated = spawnSync(ffmpeg, ['-y', '-f', 'lavfi', '-i', 'testsrc2=size=320x240:rate=24', '-t', '4', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', videoPath], { encoding: 'utf8' })
    if (generated.status !== 0) throw new Error(generated.stderr)

    const analysis = { productSummary: '测试商品', overallSummary: '整体结构', hook: '钩子', reusableMethod: '可复用方法', shots: [{ start: 0, end: 3, visual: '画面', speech: '口播', subtitles: '字幕', purpose: '钩子' }] }
    const promptSets = ['adapt', 'selling-point', 'scenario'].map((direction) => ({ id: direction, direction, name: direction, summary: '思路', fullPrompt: '完整提示词', shots: [], negativePrompt: '约束' }))
    const fetcher = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify({ analysis }) } }] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify({ promptSets }) } }] }) })

    const result = await analyzeWorkspace({
      category: '测试类目',
      videos: [{ id: 'video-1', title: '参考视频', filePath: videoPath }],
      config: { baseUrl: 'https://api.example.com/v1', apiKey: 'secret', visionModel: 'vision-v1', transcriptionModel: '' },
      framesDir: path.join(directory, 'frames'),
      fetcher,
    })

    expect(fetcher).toHaveBeenCalledTimes(2)
    expect(result.analyses[0].videoId).toBe('video-1')
    expect(result.analyses[0].shots[0].keyframe).toContain('/media/frames/')
    expect(result.promptSets).toHaveLength(3)
    expect(result.isExample).toBe(false)
  }, 30000)
})
