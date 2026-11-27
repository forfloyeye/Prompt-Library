import { describe, expect, it } from 'vitest'
import { parseAnalysisResult, parsePromptSetsResult } from '../server/ai.mjs'

describe('stage-specific AI result parsing', () => {
  it('requires storyboard shots in a video analysis', () => {
    expect(() => parseAnalysisResult('{"analysis":{"productSummary":"商品"}}')).toThrow('模型结果缺少分镜分析')
    expect(parseAnalysisResult('{"analysis":{"productSummary":"商品","shots":[]}}').analysis.productSummary).toBe('商品')
  })

  it('requires exactly three prompt sets in prompt generation', () => {
    expect(() => parsePromptSetsResult('{"promptSets":[]}')).toThrow('模型必须返回 3 套提示词')
    expect(parsePromptSetsResult('{"promptSets":[{},{},{}]}').promptSets).toHaveLength(3)
  })
})
