import fs from 'node:fs'

const image = fs.readFileSync('artifacts/taobao-product-search.webp').toString('base64')
const response = await fetch('http://127.0.0.1:11434/api/chat', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    model: 'qwen3-vl:2b',
    messages: [{
      role: 'user',
      content: '识别这张电商图片。不要解释分析过程。只返回 JSON：{"product":"商品","visual":"主体、颜色、构图、文字和场景","prompt":"一段可用于生成同类商品图的中文提示词"}',
      images: [image],
    }],
    think: false,
    options: { num_predict: 1500 },
    stream: false,
  }),
  signal: AbortSignal.timeout(300000),
})
const payload = await response.json()
if (!response.ok) throw new Error(JSON.stringify(payload))
console.log(JSON.stringify(payload, null, 2))
