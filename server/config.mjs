import 'dotenv/config'
import fs from 'node:fs'
import path from 'node:path'

const defaults = { baseUrl: 'http://127.0.0.1:11434', apiKey: '', visionModel: 'qwen3-vl:2b', transcriptionModel: '', collectorUrl: '', taobaoCollectorUrl: '' }

function cleanUrl(value, label = '服务地址') {
  const text = String(value ?? '').trim().replace(/\/$/, '')
  if (!text) return ''
  let url
  try { url = new URL(text) } catch { throw new Error(`${label}格式不正确`) }
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('服务地址必须使用 http/https')
  return text
}

function configPath(dataDir) { return path.join(dataDir, 'config.json') }

export function readConfig(dataDir) {
  let saved = {}
  try { saved = JSON.parse(fs.readFileSync(configPath(dataDir), 'utf8')) } catch (error) { if (error.code !== 'ENOENT') saved = {} }
  return {
    baseUrl: saved.baseUrl || process.env.AI_BASE_URL || defaults.baseUrl,
    apiKey: saved.apiKey ?? process.env.AI_API_KEY ?? defaults.apiKey,
    visionModel: saved.visionModel || process.env.AI_VISION_MODEL || defaults.visionModel,
    transcriptionModel: saved.transcriptionModel ?? process.env.AI_TRANSCRIPTION_MODEL ?? defaults.transcriptionModel,
    collectorUrl: saved.collectorUrl ?? process.env.DOUYIN_COLLECTOR_URL ?? defaults.collectorUrl,
    taobaoCollectorUrl: saved.taobaoCollectorUrl ?? process.env.TAOBAO_COLLECTOR_URL ?? defaults.taobaoCollectorUrl,
  }
}

export function saveConfig(dataDir, input) {
  const current = readConfig(dataDir)
  const next = {
    baseUrl: cleanUrl(input.baseUrl ?? current.baseUrl, 'API 地址'),
    apiKey: String(input.apiKey ?? '').trim() || current.apiKey,
    visionModel: String(input.visionModel ?? current.visionModel).trim(),
    transcriptionModel: String(input.transcriptionModel ?? current.transcriptionModel).trim(),
    collectorUrl: cleanUrl(input.collectorUrl ?? current.collectorUrl, '采集服务地址'),
    taobaoCollectorUrl: cleanUrl(input.taobaoCollectorUrl ?? current.taobaoCollectorUrl, '淘宝采集服务地址'),
  }
  fs.mkdirSync(dataDir, { recursive: true })
  fs.writeFileSync(configPath(dataDir), JSON.stringify(next, null, 2), { mode: 0o600 })
  return next
}

export function publicConfig(config) {
  return {
    baseUrl: config.baseUrl,
    visionModel: config.visionModel,
    transcriptionModel: config.transcriptionModel,
    collectorUrl: config.collectorUrl,
    taobaoCollectorUrl: config.taobaoCollectorUrl,
    hasApiKey: Boolean(config.apiKey),
  }
}
