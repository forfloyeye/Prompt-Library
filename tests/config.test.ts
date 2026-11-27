import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { publicConfig, readConfig, saveConfig } from '../server/config.mjs'

const directories: string[] = []
const makeDirectory = () => {
  const directory = mkdtempSync(path.join(tmpdir(), 'prompt-library-config-'))
  directories.push(directory)
  return directory
}

afterEach(() => directories.splice(0).forEach((directory) => rmSync(directory, { recursive: true, force: true })))

describe('local client configuration', () => {
  it('saves settings and preserves an existing API key when the replacement is blank', () => {
    const directory = makeDirectory()
    saveConfig(directory, { baseUrl: 'https://api.example.com/v1/', visionModel: 'vision-v1', apiKey: 'secret' })
    const saved = saveConfig(directory, { baseUrl: 'https://api.example.com/v1', visionModel: 'vision-v2', apiKey: '' })
    expect(saved.apiKey).toBe('secret')
    expect(saved.visionModel).toBe('vision-v2')
    expect(readConfig(directory).baseUrl).toBe('https://api.example.com/v1')
  })

  it('never exposes the API key through public configuration', () => {
    const directory = makeDirectory()
    saveConfig(directory, { apiKey: 'secret' })
    const config = publicConfig(readConfig(directory))
    expect(config.hasApiKey).toBe(true)
    expect(JSON.stringify(config)).not.toContain('secret')
  })

  it('rejects non-HTTP service addresses', () => {
    expect(() => saveConfig(makeDirectory(), { baseUrl: 'file:///tmp/api' })).toThrow('服务地址必须使用 http/https')
  })
})
