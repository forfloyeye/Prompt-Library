import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { addImageType, createAsset, deleteAsset, readLibrary, updateAsset } from '../server/library.mjs'

const directories: string[] = []
const directory = () => {
  const value = mkdtempSync(path.join(tmpdir(), 'prompt-image-store-'))
  directories.push(value)
  return value
}
afterEach(() => directories.splice(0).forEach((value) => rmSync(value, { recursive: true, force: true })))

const input = {
  name: '保温杯品牌首图', category: '保温杯', scene: 'AI 主图', imageType: '品牌首图',
  summary: '测试', basePrompt: '生成商品首图', negativePrompt: '不变形', productConstraints: '保持结构', validationNotes: '',
  source: { title: '保温杯', url: '', analysis: '分析', images: [] },
  modelVariants: [{ tool: '即梦', prompt: '提示词', negativePrompt: '不变形' }],
}

describe('atomic image prompt library', () => {
  it('creates, updates, verifies, adds variants, and deletes assets', () => {
    const dir = directory()
    expect(readLibrary(dir).imageTypes.length).toBeGreaterThan(5)
    const created = createAsset(dir, input)
    expect(created.status).toBe('draft')
    expect(readLibrary(dir).prompts).toHaveLength(1)
    const updated = updateAsset(dir, created.id, { status: 'verified', validationNotes: '已测试', modelVariants: [...created.modelVariants, { tool: 'Midjourney', prompt: 'MJ', negativePrompt: '' }] })
    expect(updated.status).toBe('verified')
    expect(updated.modelVariants).toHaveLength(2)
    expect(readLibrary(dir).prompts[0].createdAt).toBe(created.createdAt)
    deleteAsset(dir, created.id)
    expect(readLibrary(dir).prompts).toHaveLength(0)
    expect(() => JSON.parse(readFileSync(path.join(dir, 'library.json'), 'utf8'))).not.toThrow()
  })

  it('adds a custom image type and rejects duplicates', () => {
    const dir = directory()
    addImageType(dir, { name: '用户评价图', scene: 'AI 详情图', purpose: '展示口碑', composition: '评价卡片', aspectRatio: '3:4' })
    expect(readLibrary(dir).imageTypes.some((type) => type.name === '用户评价图')).toBe(true)
    expect(() => addImageType(dir, { name: '用户评价图', scene: 'AI 详情图' })).toThrow('该场景下已存在同名图片类型')
  })

  it('rejects incomplete assets and invalid statuses', () => {
    const dir = directory()
    expect(() => createAsset(dir, { ...input, basePrompt: '' })).toThrow('基础提示词不能为空')
    const created = createAsset(dir, input)
    expect(() => updateAsset(dir, created.id, { status: 'published' })).toThrow('无效的提示词状态')
  })
})
