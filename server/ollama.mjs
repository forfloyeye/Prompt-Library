export function isOllamaConfig(config) {
  try { return new URL(config.baseUrl || '').port === '11434' } catch { return false }
}

export async function ensureOllamaReady(config, fetcher = fetch) {
  let response
  try { response = await fetcher('http://127.0.0.1:11434/api/tags', { signal: AbortSignal.timeout(5000) }) } catch {
    throw new Error('未检测到本地 Ollama 服务，请先启动 Ollama。')
  }
  if (!response.ok) throw new Error('本地 Ollama 服务不可用')
  const payload = await response.json()
  if (!payload.models?.some((model) => model.name === config.visionModel)) {
    throw new Error(`本地模型 ${config.visionModel} 尚未下载，请先执行 ollama pull ${config.visionModel}`)
  }
}

export async function ollamaChat(config, messages, fetcher = fetch) {
  const nativeMessages = messages.map((message) => {
    if (!Array.isArray(message.content)) return { role: message.role, content: String(message.content ?? '') }
    const text = message.content.filter((part) => part.type === 'text').map((part) => part.text ?? '').join('\n')
    const images = message.content.filter((part) => part.type === 'image_url').map((part) => String(part.image_url?.url ?? '').split(',')[1]).filter(Boolean)
    return { role: message.role, content: text, images }
  })
  const response = await fetcher('http://127.0.0.1:11434/api/chat', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: config.visionModel,
      messages: nativeMessages,
      think: false,
      options: { num_ctx: 49152, num_predict: 12000 },
      stream: false,
    }),
    signal: AbortSignal.timeout(1800000),
  })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(`本地视觉模型返回 ${response.status}${payload.error ? `：${payload.error}` : ''}`)
  const content = payload.message?.content ?? ''
  if (!content) throw new Error('本地视觉模型没有返回有效内容')
  return content
}
