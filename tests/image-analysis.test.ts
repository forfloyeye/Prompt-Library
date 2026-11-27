import { describe, expect, it, vi } from 'vitest'
import { analyzeImageWorkspace, parseImageCandidates, parseProductImageAnalysis } from '../server/image-analysis.mjs'

const pixel = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAFgQIA7l5iWQAAAABJRU5ErkJggg=='
const analysis = { productSummary: '商品卖点', audience: '通勤人群', visualSummary: '视觉总结', composition: '商品居中', lighting: '柔和侧光', reusableMethods: '场景加细节', avoidCopying: '不复制品牌', evidenceWarning: '' }
const candidate = (type: string, index: number) => ({ name: `${type}${index}`, summary: '思路', basePrompt: '基础提示词', negativePrompt: '不变形', productConstraints: '保持结构', modelVariants: [{ tool: '即梦', prompt: '提示词', negativePrompt: '不变形' }] })

describe('image analysis parsing and workflow', () => {
  it('validates analysis and candidate counts', () => {
    expect(parseProductImageAnalysis(JSON.stringify({ analysis })).analysis.composition).toBe('商品居中')
    expect(() => parseImageCandidates(JSON.stringify({ candidates: [] }), ['品牌首图'])).toThrow('每种图片类型必须生成 2 套候选提示词')
    expect(parseImageCandidates(JSON.stringify({ candidates: [candidate('品牌首图', 1), candidate('品牌首图', 2)] }), ['品牌首图']).candidates).toHaveLength(2)
  })

  it('sends image content and creates two candidates for each selected type', async () => {
    const candidates = ['品牌首图', '商品细节图'].flatMap((type) => [candidate(type, 1), candidate(type, 2)])
    const fetcher = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify({ analysis }) } }] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify({ candidates }) } }] }) })
    const result = await analyzeImageWorkspace({
      products: [{ id: 'p1', title: '保温杯', url: '', sales: 1000, productText: '轻量保温', images: [{ dataUrl: pixel }] }],
      category: '保温杯', scene: 'AI 主图', imageTypes: ['品牌首图', '商品细节图'], tools: ['即梦'],
      config: { baseUrl: 'https://api.example.com/v1', apiKey: 'secret', visionModel: 'vision-v1' }, fetcher,
    })
    expect(fetcher).toHaveBeenCalledTimes(2)
    expect(result.candidates).toHaveLength(4)
    expect(result.candidates[0].status).toBe('draft')
    expect(result.candidates[0].imageType).toBe('品牌首图')
  })
})
