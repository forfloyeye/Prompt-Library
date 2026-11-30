import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import request from 'supertest'
import { afterEach, describe, expect, it } from 'vitest'
import { createApp } from '../server/app.mjs'

const directories: string[] = []
afterEach(() => directories.splice(0).forEach((value) => rmSync(value, { recursive: true, force: true })))

describe('data source API', () => {
  it('imports, removes, and records analysis runs', async () => {
    const directory = mkdtempSync(path.join(tmpdir(), 'data-source-api-')); directories.push(directory)
    const app = createApp({ dataDir: directory })
    const imported = await request(app).post('/api/products').send({ category: '保温杯', products: [{ title: '保温杯', url: 'https://item.taobao.com/1', mainImage: '/main.png' }] }).expect(201)
    await request(app).delete(`/api/products/${imported.body[0].id}`).expect(204)
    const run = await request(app).post('/api/analysis-runs').send({ category: '保温杯', productSnapshot: [imported.body[0]], analyses: [], candidateIds: [] }).expect(201)
    expect(run.body.category).toBe('保温杯')
    const library = await request(app).get('/api/library').expect(200)
    expect(library.body.analysisRuns).toHaveLength(1)
  })
})
