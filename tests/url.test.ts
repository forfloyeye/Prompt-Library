import { describe, expect, it } from 'vitest'
import { normalizeReferenceUrl } from '../src/lib/workspace'

describe('normalizeReferenceUrl', () => {
  it('normalizes an HTTPS video URL', () => {
    expect(normalizeReferenceUrl(' https://www.douyin.com/video/123 ')).toBe('https://www.douyin.com/video/123')
  })

  it('rejects empty, malformed, and non-web URLs', () => {
    expect(() => normalizeReferenceUrl('')).toThrow('请输入视频链接')
    expect(() => normalizeReferenceUrl('not-a-url')).toThrow('请输入有效的 http/https 视频链接')
    expect(() => normalizeReferenceUrl('file:///tmp/video.mp4')).toThrow('请输入有效的 http/https 视频链接')
  })
})
