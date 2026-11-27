import { describe, expect, it } from 'vitest'
import { parseServerArgs } from '../server/args.mjs'

describe('parseServerArgs', () => {
  it('accepts Vite-style host and port arguments for the unified local server', () => {
    expect(parseServerArgs(['--host', '0.0.0.0', '--port', '7100'])).toEqual({ host: '0.0.0.0', port: 7100 })
    expect(parseServerArgs(['--port=7120'])).toEqual({ host: '127.0.0.1', port: 7120 })
  })

  it('rejects invalid ports', () => {
    expect(() => parseServerArgs(['--port', '99999'])).toThrow('端口必须是 0—65535 的整数')
  })
})
