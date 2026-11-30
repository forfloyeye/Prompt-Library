import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import request from 'supertest'
import { afterEach, describe, expect, it } from 'vitest'
import { createApp } from '../server/app.mjs'

const directories: string[] = []
afterEach(() => directories.splice(0).forEach((value) => rmSync(value, { recursive: true, force: true })))

describe('category API', () => {
  it('creates and returns persistent category definitions', async () => {
    const directory = mkdtempSync(path.join(tmpdir(), 'category-api-')); directories.push(directory)
    const app = createApp({ dataDir: directory })
    const created = await request(app).post('/api/categories').send({ name: '宠物用品', parentId: null, aliases: ['宠物'] }).expect(201)
    expect(created.body.name).toBe('宠物用品')
    const library = await request(app).get('/api/library').expect(200)
    expect(library.body.categories[0].id).toBe(created.body.id)
  })
})
