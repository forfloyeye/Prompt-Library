import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createApp } from './app.mjs'
import { parseServerArgs } from './args.mjs'

const rootDir = fileURLToPath(new URL('..', import.meta.url))
const dataDir = process.env.APP_DATA_DIR || path.join(rootDir, 'data')
const production = process.env.NODE_ENV === 'production'
const { host, port } = parseServerArgs(process.argv.slice(2))
const app = createApp({ dataDir, serveStatic: production })
const server = http.createServer(app)
let vite

if (!production) {
  const { createServer } = await import('vite')
  vite = await createServer({ root: rootDir, server: { middlewareMode: true, hmr: { server } }, appType: 'spa' })
  app.use(vite.middlewares)
}

server.listen(port, host, () => {
  const address = server.address()
  const actualPort = typeof address === 'object' && address ? address.port : port
  console.log(`\nPrompt Library 已启动：http://${host}:${actualPort}\n`)
})

async function shutdown() {
  await vite?.close()
  server.close(() => process.exit(0))
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
