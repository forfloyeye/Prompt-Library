import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import request from 'supertest'
import { afterEach, describe, expect, it } from 'vitest'
import { createApp } from '../server/app.mjs'

const directories: string[] = []
const makeApp = () => {
  const directory = mkdtempSync(path.join(tmpdir(), 'prompt-library-api-'))
  directories.push(directory)
  return createApp({ dataDir: directory })
}

afterEach(() => directories.splice(0).forEach((directory) => rmSync(directory, { recursive: true, force: true })))

describe('local API', () => {
  it('reports configuration without exposing secrets', async () => {
    const response = await request(makeApp()).get('/api/config').expect(200)
    expect(response.body.hasApiKey).toBe(false)
    expect(response.body).not.toHaveProperty('apiKey')
  })

  it('returns an actionable collector error without a configured data source', async () => {
    const response = await request(makeApp()).post('/api/collect').send({ category: '保温杯', range: '7', limit: 20 }).expect(503)
    expect(response.body.error).toContain('尚未配置抖音采集服务')
  })

  it('requires a category before collecting', async () => {
    const response = await request(makeApp()).post('/api/collect').send({ category: '', range: '7', limit: 20 }).expect(400)
    expect(response.body.error).toBe('请输入商品类目')
  })

  it('requires a video file for upload', async () => {
    const response = await request(makeApp()).post('/api/videos/upload').expect(400)
    expect(response.body.error).toBe('请选择要上传的视频')
  })
})
