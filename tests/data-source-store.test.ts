import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { createAnalysisRun, createAsset, importProducts, readLibrary, removeProduct } from '../server/library.mjs'

const directories: string[] = []
const makeDirectory = () => { const value = mkdtempSync(path.join(tmpdir(), 'data-source-')); directories.push(value); return value }
afterEach(() => directories.splice(0).forEach((value) => rmSync(value, { recursive: true, force: true })))

const product = { id: 'p1', title: '保温杯', url: 'https://item.taobao.com/1', shop: '店铺', mainImage: '/main.png', detailImages: ['/detail.png'], productText: '轻量保温', source: 'taobao', selected: true }
const asset = { name: '首图', category: '保温杯', scene: 'AI 主图', imageType: '品牌首图', basePrompt: '提示词', source: { title: '聚合', url: '', analysis: '', images: [] }, modelVariants: [] }

describe('category data sources and analysis runs', () => {
  it('imports, deduplicates, removes products, and preserves analysis snapshots', () => {
    const directory = makeDirectory()
    const imported = importProducts(directory, '保温杯', [product, product])
    expect(imported).toHaveLength(1)
    const run = createAnalysisRun(directory, { category: '保温杯', productSnapshot: imported, analyses: [{ productId: 'p1', extractedPrompt: '草稿' }], candidateIds: ['candidate-1'] })
    expect(run.productIds).toEqual([imported[0].id])
    removeProduct(directory, imported[0].id)
    expect(readLibrary(directory).products).toHaveLength(0)
    expect(readLibrary(directory).analysisRuns[0].productSnapshot[0].title).toBe('保温杯')
  })

  it('rejects duplicate prompt content in the same category and image type', () => {
    const directory = makeDirectory()
    createAsset(directory, asset)
    expect(() => createAsset(directory, asset)).toThrow('相同内容的提示词已存在')
  })
})
