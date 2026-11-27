import { describe, expect, it } from 'vitest'
import {
  formatMetric,
  promptSetToText,
  toggleVideoSelection,
  parseWorkspaceImport,
} from '../src/lib/workspace'
import type { PromptSet, ReferenceVideo } from '../src/types'

const video = (id: string, selected = false): ReferenceVideo => ({
  id,
  title: `视频 ${id}`,
  author: '测试达人',
  url: `https://www.douyin.com/video/${id}`,
  cover: '',
  views: 12000,
  likes: 800,
  source: 'douyin',
  selected,
})

describe('toggleVideoSelection', () => {
  it('selects videos and allows at most three selected videos', () => {
    const videos = [video('1', true), video('2', true), video('3', true), video('4')]
    expect(toggleVideoSelection(videos, '4')).toEqual(videos)
    expect(toggleVideoSelection(videos, '2').find((item) => item.id === '2')?.selected).toBe(false)
  })
})

describe('formatMetric', () => {
  it('formats large numbers with Chinese units', () => {
    expect(formatMetric(12000)).toBe('1.2万')
    expect(formatMetric(120000000)).toBe('1.2亿')
    expect(formatMetric(890)).toBe('890')
  })
})

describe('promptSetToText', () => {
  it('includes the full prompt, every shot, and negative constraints', () => {
    const promptSet: PromptSet = {
      id: 'a',
      direction: 'adapt',
      name: '原拍法复刻',
      summary: '保留原视频结构',
      fullPrompt: '完整提示词',
      shots: [
        { index: 1, timing: '0-3 秒', visual: '商品近景', speech: '口播一', prompt: '镜头提示词一' },
        { index: 2, timing: '3-6 秒', visual: '使用场景', speech: '口播二', prompt: '镜头提示词二' },
      ],
      negativePrompt: '不得改变商品颜色',
    }
    const text = promptSetToText(promptSet)
    expect(text).toContain('完整提示词')
    expect(text).toContain('镜头提示词一')
    expect(text).toContain('镜头提示词二')
    expect(text).toContain('不得改变商品颜色')
  })
})

describe('parseWorkspaceImport', () => {
  it('accepts a saved workspace and rejects malformed JSON', () => {
    expect(parseWorkspaceImport('{"category":"保温杯","videos":[]}')).toEqual({
      category: '保温杯',
      videos: [],
    })
    expect(() => parseWorkspaceImport('{bad json')).toThrow('导入文件不是有效的 JSON')
    expect(() => parseWorkspaceImport('{"videos":[]}')).toThrow('导入文件缺少类目信息')
  })
})
