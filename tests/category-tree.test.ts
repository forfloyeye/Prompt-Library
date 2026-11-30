import { describe, expect, it } from 'vitest'
import { buildCategoryTree, filterAssetsByCategory, firstCategoryWithAssets } from '../src/lib/category'
import type { PromptAsset } from '../src/types/image'

const asset = (category: string): PromptAsset => ({
  id: category, name: category, category, scene: 'AI 主图', imageType: '品牌首图', status: 'draft', createdAt: '', updatedAt: '', summary: '', basePrompt: '', negativePrompt: '', productConstraints: '', validationNotes: '', source: { title: '', url: '', analysis: '', images: [] }, modelVariants: [],
})

describe('category workspace tree', () => {
  it('maps known categories into platform-inspired trees and aggregates parent counts', () => {
    const assets = [asset('保温杯'), asset('保温杯'), asset('蓝牙耳机'), asset('未知商品')]
    const tree = buildCategoryTree(assets)
    const home = tree.find((node) => node.name === '家居生活')
    expect(home?.assetCount).toBe(2)
    expect(home?.children[0].children[0].name).toBe('保温杯')
    expect(tree.find((node) => node.name === '数码家电')?.assetCount).toBe(1)
    expect(tree.find((node) => node.name === '未分组')?.children[0].name).toBe('未知商品')
    expect(firstCategoryWithAssets(tree)?.name).toBe('保温杯')
    expect(filterAssetsByCategory(assets, home!)).toHaveLength(2)
  })

  it('includes persistent custom categories even before they have assets', () => {
    const tree = buildCategoryTree([], [{ id: 'custom-1', name: '宠物用品', parentId: null, platformMappings: [], aliases: [], createdAt: '' }])
    expect(tree[0].name).toBe('宠物用品')
    expect(tree[0].assetCount).toBe(0)
  })
})
