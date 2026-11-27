import fs from 'node:fs'
import path from 'node:path'
import { randomUUID } from 'node:crypto'

function parseJson(text) {
  if (typeof text !== 'string') throw new Error('模型没有返回有效的 JSON')
  const value = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
  try { return JSON.parse(value) } catch { throw new Error('模型没有返回有效的 JSON') }
}

export function parseProductImageAnalysis(text) {
  const result = parseJson(text)
  if (!result?.analysis || typeof result.analysis !== 'object') throw new Error('模型结果缺少商品图文分析')
  return result
}

export function parseImageCandidates(text, imageTypes) {
  const result = parseJson(text)
  if (!Array.isArray(result.candidates) || result.candidates.length !== imageTypes.length * 2) {
    throw new Error('每种图片类型必须生成 2 套候选提示词')
  }
  return result
}

function messageText(message) {
  if (typeof message?.content === 'string') return message.content
  if (Array.isArray(message?.content)) return message.content.map((part) => part.text ?? '').join('')
  return ''
}

async function requestChat(config, messages, fetcher) {
  const response = await fetcher(`${config.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.apiKey}` },
    body: JSON.stringify({ model: config.visionModel, messages, temperature: 0.35, max_tokens: 10000 }),
    signal: AbortSignal.timeout(180000),
  })
  if (!response.ok) throw new Error(`模型接口返回 ${response.status}`)
  const payload = await response.json()
  const content = messageText(payload.choices?.[0]?.message)
  if (!content) throw new Error('模型接口没有返回分析内容')
  return content
}

async function imageDataUrl(image, fetcher) {
  if (image.dataUrl) return String(image.dataUrl)
  if (image.filePath) {
    const extension = path.extname(image.filePath).toLowerCase()
    const mime = extension === '.jpg' || extension === '.jpeg' ? 'image/jpeg' : extension === '.webp' ? 'image/webp' : 'image/png'
    return `data:${mime};base64,${fs.readFileSync(image.filePath).toString('base64')}`
  }
  if (image.url) {
    const response = await fetcher(image.url, { signal: AbortSignal.timeout(30000) })
    if (!response.ok) throw new Error(`商品图片下载失败：${response.status}`)
    const mime = response.headers?.get?.('content-type')?.split(';')[0] || 'image/jpeg'
    if (!mime.startsWith('image/')) throw new Error('商品图片地址没有返回图片内容')
    const buffer = Buffer.from(await response.arrayBuffer())
    if (buffer.length > 10 * 1024 * 1024) throw new Error('单张商品图片不能超过 10 MB')
    return `data:${mime};base64,${buffer.toString('base64')}`
  }
  return ''
}

async function analyzeProduct(product, category, config, fetcher) {
  const content = [{
    type: 'text',
    text: `你是电商视觉分析师。分析「${category}」商品的标题、文案和所附图片。商品标题：${product.title}\n商品文案：${product.productText || '未提供'}\n\n输出核心卖点、目标人群、视觉表现、构图、光线、可复用手法和不应复制的内容。高销量不代表图片质量，不作转化因果推断。没有图片证据时明确提示，不编造。只返回 JSON：{"analysis":{"productSummary":"","audience":"","visualSummary":"","composition":"","lighting":"","reusableMethods":"","avoidCopying":"","evidenceWarning":""}}`,
  }]
  const publicImages = []
  for (const image of product.images.slice(0, 9)) {
    const dataUrl = await imageDataUrl(image, fetcher)
    if (dataUrl) content.push({ type: 'image_url', image_url: { url: dataUrl } })
    if (image.publicUrl) publicImages.push(image.publicUrl)
  }
  const text = await requestChat(config, [{ role: 'user', content }], fetcher)
  const { analysis } = parseProductImageAnalysis(text)
  return {
    productId: product.id,
    productSummary: String(analysis.productSummary ?? ''),
    audience: String(analysis.audience ?? ''),
    visualSummary: String(analysis.visualSummary ?? ''),
    composition: String(analysis.composition ?? ''),
    lighting: String(analysis.lighting ?? ''),
    reusableMethods: String(analysis.reusableMethods ?? ''),
    avoidCopying: String(analysis.avoidCopying ?? ''),
    evidenceWarning: publicImages.length || product.images.length ? String(analysis.evidenceWarning ?? '') : '未提供商品图片，本次主要基于商品文案分析。',
  }
}

export async function analyzeImageWorkspace({ products, category, scene, imageTypes, tools, config, fetcher = fetch }) {
  const analyses = []
  for (const product of products.slice(0, 3)) analyses.push(await analyzeProduct(product, category, config, fetcher))
  const prompt = `你是电商图片提示词专家。基于商品图文分析，为类目「${category}」、业务场景「${scene}」生成候选提示词。\n分析依据：${JSON.stringify(analyses)}\n图片类型：${JSON.stringify(imageTypes)}\n生图工具：${JSON.stringify(tools)}\n\n每种图片类型严格生成 2 套候选，顺序与图片类型一致。每套包含通用基础提示词、负面约束、商品一致性要求，以及每个生图工具对应的 modelVariants。突出构图、场景、商品占比、光线、材质、镜头和文案留白，不复制品牌文案，不编造属性。只返回 JSON：{"candidates":[{"name":"","summary":"","basePrompt":"","negativePrompt":"","productConstraints":"","modelVariants":[{"tool":"","prompt":"","negativePrompt":""}]}]}`
  const text = await requestChat(config, [{ role: 'user', content: prompt }], fetcher)
  const { candidates } = parseImageCandidates(text, imageTypes)
  const now = new Date().toISOString()
  const first = products[0]
  const firstAnalysis = analyses[0]
  return {
    analyses,
    candidates: candidates.map((candidate, index) => ({
      id: randomUUID(),
      name: String(candidate.name ?? `${category}${imageTypes[Math.floor(index / 2)]}`),
      category,
      scene,
      imageType: imageTypes[Math.floor(index / 2)],
      status: 'draft',
      createdAt: now,
      updatedAt: now,
      summary: String(candidate.summary ?? ''),
      basePrompt: String(candidate.basePrompt ?? ''),
      negativePrompt: String(candidate.negativePrompt ?? ''),
      productConstraints: String(candidate.productConstraints ?? ''),
      validationNotes: '',
      source: {
        title: String(first.title ?? ''),
        url: String(first.url ?? ''),
        sales: first.sales,
        analysis: firstAnalysis.visualSummary,
        images: first.images.map((image) => image.publicUrl).filter(Boolean).slice(0, 9),
      },
      modelVariants: Array.isArray(candidate.modelVariants) ? candidate.modelVariants.map((variant) => ({
        id: randomUUID(), tool: String(variant.tool ?? ''), prompt: String(variant.prompt ?? ''), negativePrompt: String(variant.negativePrompt ?? ''), updatedAt: now,
      })).filter((variant) => variant.tool) : [],
    })),
  }
}
