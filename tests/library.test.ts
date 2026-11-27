import { describe, expect, it } from 'vitest'
import { filterPromptAssets, getLibraryStats } from '../src/lib/library'
import type { ImageTypeDefinition, PromptAsset } from '../src/types/image'

const asset = (overrides: Partial<PromptAsset> = {}): PromptAsset => ({
  id: 'asset-1',
  name: '保温杯通勤品牌首图',
  category: '保温杯',
  scene: 'AI 主图',
  imageType: '品牌首图',
  status: 'draft',
  createdAt: '2026-11-27T00:00:00.000Z',
  updatedAt: '2026-11-27T00:00:00.000Z',
  summary: '通勤场景中的商品首图',
  basePrompt: '商品位于通勤包旁',
  negativePrompt: '不变形',
  productConstraints: '保持杯身结构',
  validationNotes: '',
  source: { title: '轻量保温杯', url: '', analysis: '参考构图', images: [] },
  modelVariants: [{ id: 'variant-1', tool: '即梦', prompt: '提示词', negativePrompt: '不变形', updatedAt: '2026-11-27T00:00:00.000Z' }],
  ...overrides,
})

const imageTypes: ImageTypeDefinition[] = [
  { id: 'hero', name: '品牌首图', scene: 'AI 主图', purpose: '建立第一印象', composition: '商品居中', aspectRatio: '1:1', builtIn: true, createdAt: '' },
  { id: 'detail', name: '商品细节图', scene: 'AI 主图', purpose: '展示细节', composition: '微距', aspectRatio: '1:1', builtIn: true, createdAt: '' },
]

describe('filterPromptAssets', () => {
  const assets = [
    asset(),
    asset({ id: 'asset-2', name: '耳机细节图', category: '耳机', imageType: '商品细节图', status: 'verified', modelVariants: [{ id: 'v2', tool: 'Midjourney', prompt: 'detail', negativePrompt: '', updatedAt: '' }] }),
  ]

  it('combines taxonomy, status, tool, and keyword filters', () => {
    expect(filterPromptAssets(assets, { category: '保温杯', scene: 'AI 主图', imageType: '品牌首图', tool: '即梦', status: 'draft', search: '通勤' })).toHaveLength(1)
    expect(filterPromptAssets(assets, { status: 'verified' })).toHaveLength(1)
    expect(filterPromptAssets(assets, { search: '不存在' })).toHaveLength(0)
  })

  it('treats empty and all filters as no restriction', () => {
    expect(filterPromptAssets(assets, { category: 'all', scene: '', imageType: 'all', tool: '', status: 'all', search: '' })).toHaveLength(2)
  })
})

describe('getLibraryStats', () => {
  it('counts total, verified, image types, and distinct tools', () => {
    const assets = [asset(), asset({ id: 'asset-2', status: 'verified', modelVariants: [{ id: 'v2', tool: 'Midjourney', prompt: '', negativePrompt: '', updatedAt: '' }] })]
    expect(getLibraryStats(assets, imageTypes)).toEqual({ total: 2, verified: 1, imageTypes: 2, tools: 2 })
  })
})
