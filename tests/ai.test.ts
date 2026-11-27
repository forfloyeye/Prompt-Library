import { describe, expect, it } from 'vitest'
import { parseStructuredResult } from '../server/ai.mjs'

const validResult = {
  analysis: {
    productSummary: '保温杯，核心卖点为长效保温。',
    overallSummary: '通过早餐场景和蒸汽特写建立保温认知。',
    hook: '用下午仍然滚烫的结果制造反差。',
    reusableMethod: '结果前置，再展示使用过程。',
    shots: [
      {
        id: 'shot-1',
        start: 0,
        end: 3,
        keyframe: '',
        visual: '保温杯置于早餐桌面，镜头缓慢推近。',
        speech: '早上装的热水，下午还是热的。',
        subtitles: '长效保温',
        purpose: '开场钩子',
      },
    ],
  },
  promptSets: [
    {
      id: 'adapt',
      direction: 'adapt',
      name: '原拍法复刻',
      summary: '保留原视频结构。',
      fullPrompt: '生成一支保温杯带货视频。',
      shots: [{ index: 1, timing: '0-3 秒', visual: '商品近景', speech: '口播', prompt: '近景推近' }],
      negativePrompt: '不改变杯身结构和颜色。',
    },
    {
      id: 'selling-point',
      direction: 'selling-point',
      name: '卖点强化',
      summary: '突出保温效果。',
      fullPrompt: '生成保温实验视频。',
      shots: [],
      negativePrompt: '不虚构检测数据。',
    },
    {
      id: 'scenario',
      direction: 'scenario',
      name: '场景种草',
      summary: '突出通勤场景。',
      fullPrompt: '生成通勤使用视频。',
      shots: [],
      negativePrompt: '不出现错误品牌。',
    },
  ],
}

describe('parseStructuredResult', () => {
  it('parses raw JSON returned by the model', () => {
    expect(parseStructuredResult(JSON.stringify(validResult)).promptSets).toHaveLength(3)
  })

  it('parses JSON wrapped in a Markdown code fence', () => {
    expect(parseStructuredResult(`\`\`\`json\n${JSON.stringify(validResult)}\n\`\`\``).analysis.shots).toHaveLength(1)
  })

  it('rejects malformed JSON with a useful error', () => {
    expect(() => parseStructuredResult('not json')).toThrow('模型没有返回有效的 JSON')
  })

  it('rejects results without exactly three prompt sets', () => {
    const invalid = { ...validResult, promptSets: validResult.promptSets.slice(0, 2) }
    expect(() => parseStructuredResult(JSON.stringify(invalid))).toThrow('模型必须返回 3 套提示词')
  })
})
