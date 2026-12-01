import { describe, expect, it, vi } from 'vitest'
import { analyzeImageWorkspace, parseImageCandidates, parseProductImageAnalysis } from '../server/image-analysis.mjs'

const pixel = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAFgQIA7l5iWQAAAABJRU5ErkJggg=='
const analysis = { productSummary: '商品卖点', audience: '通勤人群', visualSummary: '视觉总结', composition: '商品居中', lighting: '柔和侧光', reusableMethods: '场景加细节', avoidCopying: '不复制品牌', extractedPrompt: '单商品提示词', evidenceWarning: '' }
const candidate = (index: number) => ({ name: `类目提示词${index}`, summary: '聚合思路', basePrompt: '基础提示词', negativePrompt: '不变形', productConstraints: '保持结构' })
const mainTypes = ['白底图', '品牌首图', '核心卖点图', '功能演示图', '商品细节图', '多角度图', '产品对比图']
const detailTypes = ['核心卖点图', '功能演示图', '材质工艺图', '规格参数图', '使用场景图', '产品对比图']
const response = (value: unknown) => ({ ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify(value) } }] }) })

describe('ten-product category aggregation', () => {
  it('requires three candidates per image type and an extracted prompt in each analysis', () => {
    expect(parseProductImageAnalysis(JSON.stringify({ analysis })).analysis.extractedPrompt).toBe('单商品提示词')
    expect(() => parseImageCandidates(JSON.stringify({ candidates: [] }), ['品牌首图'])).toThrow('每种图片类型必须生成 3 套候选提示词')
    expect(parseImageCandidates(JSON.stringify({ candidates: [candidate(1), candidate(2), candidate(3)] }), ['品牌首图']).candidates).toHaveLength(3)
  })

  it('analyses ten products then aggregates main and detail prompts separately', async () => {
    const fetcher = vi.fn()
    for (let index = 0; index < 10; index += 1) fetcher.mockResolvedValueOnce(response({ analysis }))
    fetcher.mockResolvedValueOnce(response({ candidates: mainTypes.flatMap((_, type) => [0, 1, 2].map((index) => candidate(type * 3 + index))) }))
    fetcher.mockResolvedValueOnce(response({ candidates: detailTypes.flatMap((_, type) => [0, 1, 2].map((index) => candidate(type * 3 + index))) }))
    const products = Array.from({ length: 10 }, (_, index) => ({ id: `p${index}`, title: `保温杯${index}`, url: '', sales: 1000, productText: '轻量保温', images: [{ dataUrl: pixel, publicUrl: '/image.png' }] }))
    const result = await analyzeImageWorkspace({ products, category: '保温杯', config: { baseUrl: 'https://api.example.com/v1', apiKey: 'secret', visionModel: 'vision-v1' }, fetcher })
    expect(fetcher).toHaveBeenCalledTimes(12)
    expect(result.analyses).toHaveLength(10)
    expect(result.candidates).toHaveLength(39)
    expect(result.candidates[0].status).toBe('draft')
    expect(result.candidates[0].source.title).toBe('保温杯 · 10 个商品聚合分析')
    expect(result.candidates.every((item: { modelVariants: unknown[] }) => item.modelVariants.length === 0)).toBe(true)
  })

  it('uses one main image and batches at most three image types for local CPU analysis', async () => {
    const fetcher = vi.fn()
    const nativeResponse = (value: unknown) => ({ ok: true, json: async () => ({ message: { content: JSON.stringify(value) } }) })
    const candidatesFor = (types: string[]) => types.flatMap((_, type) => [0, 1, 2].map((index) => candidate(type * 3 + index)))
    fetcher.mockResolvedValueOnce(nativeResponse({ analysis }))
    for (const types of [mainTypes.slice(0, 3), mainTypes.slice(3, 6), mainTypes.slice(6), detailTypes.slice(0, 3), detailTypes.slice(3)]) {
      fetcher.mockResolvedValueOnce(nativeResponse({ candidates: candidatesFor(types) }))
    }
    const product = { id: 'local', title: '保温杯', url: '', productText: '轻量保温', images: Array.from({ length: 9 }, () => ({ dataUrl: pixel, publicUrl: '/image.png' })) }
    const result = await analyzeImageWorkspace({ products: [product], category: '保温杯', config: { baseUrl: 'http://127.0.0.1:11434', visionModel: 'qwen3-vl:2b' }, fetcher })
    const body = JSON.parse(fetcher.mock.calls[0][1].body)
    expect(body.messages[0].images).toHaveLength(1)
    expect(fetcher).toHaveBeenCalledTimes(6)
    expect(result.candidates).toHaveLength(39)
  })
})
