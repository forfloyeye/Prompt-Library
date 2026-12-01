import fs from 'node:fs'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { isOllamaConfig, ollamaChat } from './ollama.mjs'

const aggregationTypes = {
  'AI 主图': ['白底图', '品牌首图', '核心卖点图', '功能演示图', '商品细节图', '多角度图', '产品对比图'],
  'AI 详情图': ['核心卖点图', '功能演示图', '材质工艺图', '规格参数图', '使用场景图', '产品对比图'],
}

function parseJson(text) {
  if (typeof text !== 'string') throw new Error('模型没有返回有效的 JSON')
  const value = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
  try { return JSON.parse(value) } catch { throw new Error('模型没有返回有效的 JSON') }
}

export function parseProductImageAnalysis(text) {
  const result = parseJson(text)
  if (!result?.analysis || typeof result.analysis !== 'object') throw new Error('模型结果缺少商品图文分析')
  if (!String(result.analysis.extractedPrompt ?? '').trim()) throw new Error('每个商品分析必须包含提示词草稿')
  return result
}

export function parseImageCandidates(text, imageTypes) {
  const result = parseJson(text)
  if (!Array.isArray(result.candidates) || result.candidates.length !== imageTypes.length * 3) {
    throw new Error('每种图片类型必须生成 3 套候选提示词')
  }
  return result
}

function messageText(message) {
  if (typeof message?.content === 'string') return message.content
  if (Array.isArray(message?.content)) return message.content.map((part) => part.text ?? '').join('')
  return ''
}

async function requestChat(config, messages, fetcher) {
  if (isOllamaConfig(config)) return ollamaChat(config, messages, fetcher)
  const response = await fetcher(`${config.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.apiKey}` },
    body: JSON.stringify({ model: config.visionModel, messages, temperature: 0.35, max_tokens: 20000 }),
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
    text: `你是电商视觉分析师。分析「${category}」商品的标题、文案和所附图片。商品标题：${product.title}\n商品文案：${product.productText || '未提供'}\n\n输出核心卖点、目标人群、视觉表现、构图、光线、可复用手法、不应复制的内容，以及一条基于该商品图片写法的通用生图提示词草稿。高销量不代表图片质量，不作转化因果推断。没有图片证据时明确提示，不编造。只返回 JSON：{"analysis":{"productSummary":"","audience":"","visualSummary":"","composition":"","lighting":"","reusableMethods":"","avoidCopying":"","extractedPrompt":"","evidenceWarning":""}}`,
  }]
  const imageLimit = isOllamaConfig(config) ? 1 : 9
  for (const image of product.images.slice(0, imageLimit)) {
    const dataUrl = await imageDataUrl(image, fetcher)
    if (dataUrl) content.push({ type: 'image_url', image_url: { url: dataUrl } })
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
    extractedPrompt: String(analysis.extractedPrompt),
    evidenceWarning: product.images.length ? String(analysis.evidenceWarning ?? '') : '未提供商品图片，本次主要基于商品文案分析。',
  }
}

async function aggregateScene(scene, analyses, category, config, fetcher) {
  const imageTypes = aggregationTypes[scene]
  const batches = []
  const batchSize = isOllamaConfig(config) ? 3 : imageTypes.length
  for (let index = 0; index < imageTypes.length; index += batchSize) batches.push(imageTypes.slice(index, index + batchSize))
  const candidates = []
  for (const batch of batches) {
    const prompt = `你是电商视觉策略与提示词专家。现在需要对同一类目的 ${analyses.length} 个商品做二次归纳，而不是复制任何单个商品。\n类目：${category}\n目标场景：${scene}\n逐商品分析与提示词草稿：${JSON.stringify(analyses)}\n需要覆盖的图片类型：${JSON.stringify(batch)}\n\n要求：\n1. 先提炼所有结果的共性、差异和适合该类目的视觉规律。\n2. 每种图片类型严格生成 3 条差异化提示词，顺序与图片类型列表一致，每条分别偏向场景化、卖点聚焦、细节信任。\n3. 提示词是类目级通用资产，不包含某个参考商品的标题、品牌、店铺或独有结构。\n4. 每条包含名称、创意说明、基础提示词、负面约束和商品一致性要求；提示词包含场景、构图、商品占比、光线、材质、镜头和文案留白。\n5. 不处理生图工具适配，不承诺销量，不编造商品属性。\n6. 只返回 JSON：{"candidates":[{"name":"","summary":"","basePrompt":"","negativePrompt":"","productConstraints":""}]}`
    const text = await requestChat(config, [{ role: 'user', content: prompt }], fetcher)
    candidates.push(...parseImageCandidates(text, batch).candidates)
  }
  return candidates
}

export async function analyzeImageWorkspace({ products, category, config, fetcher = fetch }) {
  if (!Array.isArray(products) || products.length < 1 || products.length > 50) throw new Error('每次分析需要选择 1—50 个商品')
  const analyses = []
  for (const product of products) analyses.push(await analyzeProduct(product, category, config, fetcher))

  const now = new Date().toISOString()
  const candidates = []
  for (const scene of ['AI 主图', 'AI 详情图']) {
    const imageTypes = aggregationTypes[scene]
    const aggregated = await aggregateScene(scene, analyses, category, config, fetcher)
    aggregated.forEach((candidate, index) => candidates.push({
      id: randomUUID(), name: String(candidate.name ?? `${category}${imageTypes[Math.floor(index / 3)]}`), category, scene,
      imageType: imageTypes[Math.floor(index / 3)], status: 'draft', createdAt: now, updatedAt: now,
      summary: String(candidate.summary ?? ''), basePrompt: String(candidate.basePrompt ?? ''),
      negativePrompt: String(candidate.negativePrompt ?? ''), productConstraints: String(candidate.productConstraints ?? ''), validationNotes: '',
      source: {
        title: `${category} · ${products.length} 个商品聚合分析`, url: '',
        analysis: `综合 ${products.length} 个商品的标题、主图、详情图、详情文案和逐商品提示词草稿，归纳${scene}的共性视觉方法。`,
        images: products.slice(0, 3).flatMap((product) => product.images.map((image) => image.publicUrl).filter(Boolean)).slice(0, 9),
        products: products.map((product) => ({
          id: String(product.id), title: String(product.title), url: String(product.url ?? ''),
          mainImage: String(product.images[0]?.publicUrl ?? ''),
          detailImages: product.images.slice(1).map((image) => image.publicUrl).filter(Boolean).slice(0, 8),
        })),
      },
      modelVariants: [],
    }))
  }
  return { analyses, candidates }
}
