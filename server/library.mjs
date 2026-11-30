import fs from 'node:fs'
import path from 'node:path'
import { randomUUID } from 'node:crypto'

const scenes = ['AI 主图', 'AI 详情图', '整套商品图']
const typeGroups = {
  'AI 主图': ['白底图', '品牌首图', '核心卖点图', '功能演示图', '商品细节图', '多角度图', '产品对比图'],
  'AI 详情图': ['核心卖点图', '功能演示图', '材质工艺图', '规格参数图', '使用场景图', '产品对比图'],
  '整套商品图': ['整套商品图'],
}

function builtInTypes() {
  const now = new Date().toISOString()
  return Object.entries(typeGroups).flatMap(([scene, names]) => names.map((name) => ({
    id: `builtin-${scene}-${name}`,
    name,
    scene,
    purpose: name === '白底图' ? '展示商品本体，满足基础展示需求' : `用于${scene}中的${name}表达`,
    composition: name.includes('细节') || name.includes('材质') ? '微距突出商品局部与材质' : '商品主体清晰，保留合理文案区域',
    aspectRatio: scene === 'AI 详情图' ? '3:4' : '1:1',
    builtIn: true,
    createdAt: now,
  })))
}

function filePath(dataDir) {
  return path.join(dataDir, 'library.json')
}

function writeLibrary(dataDir, value) {
  fs.mkdirSync(dataDir, { recursive: true })
  const temporary = path.join(dataDir, `library-${process.pid}-${Date.now()}.tmp`)
  fs.writeFileSync(temporary, JSON.stringify(value, null, 2), 'utf8')
  fs.renameSync(temporary, filePath(dataDir))
}

export function readLibrary(dataDir, seedPrompts = []) {
  try {
    const value = JSON.parse(fs.readFileSync(filePath(dataDir), 'utf8'))
    return {
      prompts: Array.isArray(value.prompts) ? value.prompts : [],
      imageTypes: Array.isArray(value.imageTypes) ? value.imageTypes : builtInTypes(),
      categories: Array.isArray(value.categories) ? value.categories : [],
      products: Array.isArray(value.products) ? value.products : [],
      analysisRuns: Array.isArray(value.analysisRuns) ? value.analysisRuns : [],
    }
  } catch (error) {
    if (error.code !== 'ENOENT') throw new Error('本地提示词库文件无法读取，请检查 library.json 格式')
    const value = { prompts: seedPrompts, imageTypes: builtInTypes(), categories: [], products: [], analysisRuns: [] }
    writeLibrary(dataDir, value)
    return value
  }
}

function requiredText(value, message) {
  const text = String(value ?? '').trim()
  if (!text) throw Object.assign(new Error(message), { statusCode: 400 })
  return text
}

function normalizeVariants(variants, now) {
  if (!Array.isArray(variants)) return []
  return variants.slice(0, 12).filter((variant) => String(variant.tool ?? '').trim()).map((variant) => ({
    id: String(variant.id ?? randomUUID()),
    tool: String(variant.tool).trim(),
    prompt: String(variant.prompt ?? ''),
    negativePrompt: String(variant.negativePrompt ?? ''),
    updatedAt: String(variant.updatedAt ?? now),
  }))
}

function validateAsset(input) {
  const scene = requiredText(input.scene, '业务场景不能为空')
  if (!scenes.includes(scene)) throw Object.assign(new Error('无效的业务场景'), { statusCode: 400 })
  return {
    name: requiredText(input.name, '提示词名称不能为空'),
    category: requiredText(input.category, '商品类目不能为空'),
    scene,
    imageType: requiredText(input.imageType, '图片类型不能为空'),
    summary: String(input.summary ?? ''),
    basePrompt: requiredText(input.basePrompt, '基础提示词不能为空'),
    negativePrompt: String(input.negativePrompt ?? ''),
    productConstraints: String(input.productConstraints ?? ''),
    validationNotes: String(input.validationNotes ?? ''),
    analysisRunId: String(input.analysisRunId ?? ''),
    source: {
      title: String(input.source?.title ?? ''),
      url: String(input.source?.url ?? ''),
      sales: input.source?.sales == null ? undefined : Number(input.source.sales),
      analysis: String(input.source?.analysis ?? ''),
      images: Array.isArray(input.source?.images) ? input.source.images.slice(0, 9).map(String) : [],
      products: Array.isArray(input.source?.products) ? input.source.products.slice(0, 50).map((product) => ({
        id: String(product.id ?? ''), title: String(product.title ?? ''), url: String(product.url ?? ''),
        mainImage: String(product.mainImage ?? ''), detailImages: Array.isArray(product.detailImages) ? product.detailImages.slice(0, 8).map(String) : [],
      })) : [],
    },
  }
}

export function createAsset(dataDir, input, seedPrompts = []) {
  const library = readLibrary(dataDir, seedPrompts)
  const normalizedPrompt = String(input.basePrompt ?? '').trim().replace(/\s+/g, ' ')
  if (library.prompts.some((item) => item.category === input.category && item.scene === input.scene && item.imageType === input.imageType && String(item.basePrompt).trim().replace(/\s+/g, ' ') === normalizedPrompt)) {
    throw Object.assign(new Error('相同内容的提示词已存在，本次未重复入库'), { statusCode: 409 })
  }
  const now = new Date().toISOString()
  const asset = {
    id: randomUUID(),
    ...validateAsset(input),
    status: 'draft',
    createdAt: now,
    updatedAt: now,
    modelVariants: normalizeVariants(input.modelVariants, now),
    isExample: Boolean(input.isExample),
  }
  library.prompts.unshift(asset)
  writeLibrary(dataDir, library)
  return asset
}

export function updateAsset(dataDir, id, patch, seedPrompts = []) {
  const library = readLibrary(dataDir, seedPrompts)
  const index = library.prompts.findIndex((asset) => asset.id === id)
  if (index < 0) throw Object.assign(new Error('提示词资产不存在'), { statusCode: 404 })
  const current = library.prompts[index]
  const now = new Date().toISOString()
  const status = patch.status ?? current.status
  if (!['draft', 'verified'].includes(status)) throw Object.assign(new Error('无效的提示词状态'), { statusCode: 400 })
  const merged = { ...current, ...patch, id: current.id, createdAt: current.createdAt }
  library.prompts[index] = {
    ...current,
    ...validateAsset(merged),
    status,
    updatedAt: now,
    modelVariants: patch.modelVariants ? normalizeVariants(patch.modelVariants, now) : current.modelVariants,
    isExample: current.isExample,
  }
  writeLibrary(dataDir, library)
  return library.prompts[index]
}

export function deleteAsset(dataDir, id, seedPrompts = []) {
  const library = readLibrary(dataDir, seedPrompts)
  const index = library.prompts.findIndex((asset) => asset.id === id)
  if (index < 0) throw Object.assign(new Error('提示词资产不存在'), { statusCode: 404 })
  const [removed] = library.prompts.splice(index, 1)
  writeLibrary(dataDir, library)
  return removed
}

export function addImageType(dataDir, input, seedPrompts = []) {
  const library = readLibrary(dataDir, seedPrompts)
  const scene = requiredText(input.scene, '业务场景不能为空')
  if (!scenes.includes(scene)) throw Object.assign(new Error('无效的业务场景'), { statusCode: 400 })
  const name = requiredText(input.name, '图片类型名称不能为空')
  if (library.imageTypes.some((type) => type.scene === scene && type.name === name)) {
    throw Object.assign(new Error('该场景下已存在同名图片类型'), { statusCode: 409 })
  }
  const type = {
    id: randomUUID(),
    name,
    scene,
    purpose: String(input.purpose ?? ''),
    composition: String(input.composition ?? ''),
    aspectRatio: String(input.aspectRatio ?? '1:1'),
    builtIn: false,
    createdAt: new Date().toISOString(),
  }
  library.imageTypes.push(type)
  writeLibrary(dataDir, library)
  return type
}

export function createCategory(dataDir, input, seedPrompts = []) {
  const library = readLibrary(dataDir, seedPrompts)
  const name = requiredText(input.name, '类目名称不能为空')
  const parentId = input.parentId ? String(input.parentId) : null
  if (library.categories.some((category) => category.name === name && category.parentId === parentId)) {
    throw Object.assign(new Error('同一父级下已存在该类目'), { statusCode: 409 })
  }
  const category = {
    id: randomUUID(),
    name,
    parentId,
    platformMappings: Array.isArray(input.platformMappings) ? input.platformMappings.map(String).slice(0, 10) : [],
    aliases: Array.isArray(input.aliases) ? input.aliases.map(String).filter(Boolean).slice(0, 10) : [],
    createdAt: new Date().toISOString(),
  }
  library.categories.push(category)
  writeLibrary(dataDir, library)
  return category
}

export function importProducts(dataDir, category, products, seedPrompts = []) {
  const library = readLibrary(dataDir, seedPrompts)
  const imported = []
  for (const input of products.slice(0, 50)) {
    const title = requiredText(input.title, '商品标题不能为空')
    const url = String(input.url ?? '').trim()
    const duplicate = library.products.some((product) => product.category === category && (url ? product.url === url : product.title === title))
    if (duplicate) continue
    const product = {
      id: String(input.id ?? randomUUID()), title, url, category,
      price: input.price == null ? undefined : Number(input.price), sales: input.sales == null ? undefined : Number(input.sales),
      shop: String(input.shop ?? ''), mainImage: String(input.mainImage ?? ''),
      detailImages: Array.isArray(input.detailImages) ? input.detailImages.slice(0, 8).map(String) : [],
      productText: String(input.productText ?? ''), source: String(input.source ?? 'manual'),
      status: 'active', addedAt: new Date().toISOString(), lastAnalyzedAt: '',
    }
    library.products.push(product)
    imported.push(product)
  }
  writeLibrary(dataDir, library)
  return imported
}

export function removeProduct(dataDir, id, seedPrompts = []) {
  const library = readLibrary(dataDir, seedPrompts)
  const index = library.products.findIndex((product) => product.id === id)
  if (index < 0) throw Object.assign(new Error('商品数据源不存在'), { statusCode: 404 })
  library.products.splice(index, 1)
  writeLibrary(dataDir, library)
}

export function createAnalysisRun(dataDir, input, seedPrompts = []) {
  const library = readLibrary(dataDir, seedPrompts)
  const snapshot = Array.isArray(input.productSnapshot) ? input.productSnapshot.slice(0, 50) : []
  const run = {
    id: randomUUID(), category: requiredText(input.category, '类目不能为空'), createdAt: new Date().toISOString(),
    productIds: snapshot.map((product) => String(product.id)), productSnapshot: snapshot,
    analyses: Array.isArray(input.analyses) ? input.analyses : [],
    candidateIds: Array.isArray(input.candidateIds) ? input.candidateIds.map(String) : [],
    summary: String(input.summary ?? ''),
  }
  const analyzedIds = new Set(run.productIds)
  library.products = library.products.map((product) => analyzedIds.has(product.id) ? { ...product, lastAnalyzedAt: run.createdAt } : product)
  library.analysisRuns.unshift(run)
  writeLibrary(dataDir, library)
  return run
}
