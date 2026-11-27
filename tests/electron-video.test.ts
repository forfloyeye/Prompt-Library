import { describe, expect, it } from 'vitest'
import { resolveFfmpegPath } from '../server/video.mjs'

describe('resolveFfmpegPath', () => {
  it('uses the unpacked executable in a packaged Electron client', () => {
    expect(resolveFfmpegPath('C:\\App\\resources\\app.asar\\node_modules\\ffmpeg-static\\ffmpeg.exe')).toBe('C:\\App\\resources\\app.asar.unpacked\\node_modules\\ffmpeg-static\\ffmpeg.exe')
  })

  it('keeps the development path unchanged', () => {
    expect(resolveFfmpegPath('C:\\Project\\node_modules\\ffmpeg-static\\ffmpeg.exe')).toBe('C:\\Project\\node_modules\\ffmpeg-static\\ffmpeg.exe')
  })
})
