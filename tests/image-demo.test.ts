import { describe, expect, it } from 'vitest'
import { createDemoAnalysisResult, demoProducts } from '../src/data/imageDemo'

describe('category-level demo aggregation', () => {
  it('analyses ten products and creates exactly three candidates for every main/detail image type', () => {
    const result = createDemoAnalysisResult()
    expect(demoProducts).toHaveLength(10)
    expect(result.analyses).toHaveLength(10)
    expect(result.analyses.every((analysis) => analysis.extractedPrompt.length > 0)).toBe(true)
    expect(result.candidates).toHaveLength(39)
    expect(result.candidates.filter((candidate) => candidate.scene === 'AI 主图')).toHaveLength(21)
    expect(result.candidates.filter((candidate) => candidate.scene === 'AI 详情图')).toHaveLength(18)
    expect(result.candidates.every((candidate) => candidate.status === 'draft')).toBe(true)
    expect(result.candidates.every((candidate) => (candidate.modelVariants ?? []).length === 0)).toBe(true)
    expect(result.candidates[0].source.title).toContain('10 个商品聚合分析')
  })
})
