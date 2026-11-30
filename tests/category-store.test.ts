import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { createCategory, readLibrary } from '../server/library.mjs'

const directories: string[] = []
const makeDirectory = () => { const value = mkdtempSync(path.join(tmpdir(), 'category-store-')); directories.push(value); return value }
afterEach(() => directories.splice(0).forEach((value) => rmSync(value, { recursive: true, force: true })))

describe('custom category persistence', () => {
  it('creates and persists categories with platform mappings and aliases', () => {
    const directory = makeDirectory()
    const category = createCategory(directory, { name: '宠物用品', parentId: null, platformMappings: ['淘宝宠物'], aliases: ['宠物'] })
    expect(category.id).toBeTruthy()
    expect(readLibrary(directory).categories[0].name).toBe('宠物用品')
    expect(() => createCategory(directory, { name: '宠物用品', parentId: null })).toThrow('同一父级下已存在该类目')
  })
})
