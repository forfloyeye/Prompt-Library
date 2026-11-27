import { describe, expect, it, vi } from 'vitest'
import { collectDouyin } from '../server/collect.mjs'

describe('collectDouyin', () => {
  it('fails with an actionable message when no collector is configured', async () => {
    await expect(collectDouyin({}, { category: '保温杯', range: '7', limit: 20 })).rejects.toThrow('尚未配置抖音采集服务')
  })

  it('posts the requested filters and returns the collector video list', async () => {
    const fetcher = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ videos: [{ id: '1', title: '参考视频', author: '达人', url: 'https://www.douyin.com/video/1' }] }),
    })
    const result = await collectDouyin(
      { collectorUrl: 'https://collector.example.com/search' },
      { category: '保温杯', range: '7', limit: 20 },
      fetcher,
    )
    expect(fetcher).toHaveBeenCalledWith('https://collector.example.com/search', expect.objectContaining({ method: 'POST' }))
    expect(JSON.parse(fetcher.mock.calls[0][1].body)).toEqual({ category: '保温杯', range: '7', limit: 20 })
    expect(result).toHaveLength(1)
  })
})
