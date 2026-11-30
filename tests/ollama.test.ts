import { describe, expect, it, vi } from 'vitest'
import { isOllamaConfig, ollamaChat } from '../server/ollama.mjs'

describe('local Ollama vision adapter', () => {
  it('recognizes the local endpoint and sends native image payloads without API keys', async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ message: { content: '{"product":"保温杯"}' } }) })
    const result = await ollamaChat(
      { baseUrl: 'http://127.0.0.1:11434', visionModel: 'qwen3-vl:2b' },
      [{ role: 'user', content: [{ type: 'text', text: '分析图片' }, { type: 'image_url', image_url: { url: 'data:image/png;base64,abc123' } }] }],
      fetcher,
    )
    expect(isOllamaConfig({ baseUrl: 'http://127.0.0.1:11434' })).toBe(true)
    expect(result).toBe('{"product":"保温杯"}')
    const body = JSON.parse(fetcher.mock.calls[0][1].body)
    expect(body.messages[0].images).toEqual(['abc123'])
    expect(body.think).toBe(false)
    expect(fetcher.mock.calls[0][0]).toBe('http://127.0.0.1:11434/api/chat')
  })
})
