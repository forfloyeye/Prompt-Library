import { describe, expect, it } from 'vitest'
import { createDemoAnalysisResult, demoProducts } from '../src/data/imageDemo'

describe('createDemoAnalysisResult', () => {
  it('creates product analysis and two draft candidates per selected image type', () => {
    const result = createDemoAnalysisResult(['AI 主图'], ['品牌首图', '商品细节图', '核心卖点图'], ['即梦', 'Midjourney'])
    expect(result.analyses).toHaveLength(demoProducts.length)
    expect(result.candidates).toHaveLength(6)
    expect(result.candidates.every((candidate) => candidate.status === 'draft')).toBe(true)
    expect(result.candidates.every((candidate) => candidate.modelVariants.map((variant) => variant.tool).join(',') === '即梦,Midjourney')).toBe(true)
  })
})
