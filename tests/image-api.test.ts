import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import request from 'supertest'
import { afterEach, describe, expect, it } from 'vitest'
import { createApp } from '../server/app.mjs'

const directories: string[] = []
const makeApp = () => {
  const directory = mkdtempSync(path.join(tmpdir(), 'prompt-image-api-'))
  directories.push(directory)
  return createApp({ dataDir: directory })
}
afterEach(() => directories.splice(0).forEach((directory) => rmSync(directory, { recursive: true, force: true })))

const asset = { name: '首图', category: '保温杯', scene: 'AI 主图', imageType: '品牌首图', basePrompt: '提示词', modelVariants: [], source: { title: '', url: '', analysis: '', images: [] } }

describe('image library API', () => {
  it('persists and verifies a prompt asset', async () => {
    const app = makeApp()
    const initial = await request(app).get('/api/library').expect(200)
    expect(initial.body.imageTypes.length).toBeGreaterThan(5)
    const created = await request(app).post('/api/library').send(asset).expect(201)
    expect(created.body.status).toBe('draft')
    const updated = await request(app).patch(`/api/library/${created.body.id}`).send({ status: 'verified' }).expect(200)
    expect(updated.body.status).toBe('verified')
    await request(app).delete(`/api/library/${created.body.id}`).expect(204)
  })

  it('adds custom image types and validates product collection', async () => {
    const app = makeApp()
    const response = await request(app).post('/api/image-types').send({ name: '口碑图', scene: 'AI 详情图', purpose: '口碑' }).expect(201)
    expect(response.body.builtIn).toBe(false)
    await request(app).post('/api/taobao/collect').send({ category: '' }).expect(400)
    await request(app).post('/api/images/upload').expect(400)
  })

  it('saves a Taobao collector without exposing API secrets', async () => {
    const app = makeApp()
    const response = await request(app).post('/api/config').send({ taobaoCollectorUrl: 'https://collector.example.com/taobao' }).expect(200)
    expect(response.body.taobaoCollectorUrl).toBe('https://collector.example.com/taobao')
    expect(response.body).not.toHaveProperty('apiKey')
  })
})
