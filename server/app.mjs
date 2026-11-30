import path from 'node:path'
import fs from 'node:fs'
import { randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import express from 'express'
import multer from 'multer'
import { collectDouyin } from './collect.mjs'
import { collectTaobao } from './taobao.mjs'
import { collectProducts, resolveProductLink } from './product-source.mjs'
import { addImageType, createAnalysisRun, createAsset, createCategory, deleteAsset, importProducts, readLibrary, removeProduct, updateAsset } from './library.mjs'
import { demoPromptAssets } from './demo-library.mjs'
import { publicConfig, readConfig, saveConfig } from './config.mjs'

export function createApp({ dataDir, serveStatic = false }) {
  fs.mkdirSync(dataDir, { recursive: true })
  const uploadsDir = path.join(dataDir, 'uploads')
  const framesDir = path.join(dataDir, 'frames')
  fs.mkdirSync(uploadsDir, { recursive: true })
  fs.mkdirSync(framesDir, { recursive: true })

  const app = express()
  app.disable('x-powered-by')
  app.use(express.json({ limit: '2mb' }))
  app.use('/uploads', express.static(uploadsDir))
  app.use('/media/frames', express.static(framesDir))

  const upload = multer({
    storage: multer.diskStorage({
      destination: uploadsDir,
      filename: (_request, file, callback) => {
        const extension = path.extname(file.originalname).toLowerCase().slice(0, 10) || '.mp4'
        callback(null, `${Date.now()}-${randomUUID()}${extension}`)
      },
    }),
    limits: { fileSize: 500 * 1024 * 1024, files: 1 },
    fileFilter: (_request, file, callback) => {
      const extension = path.extname(file.originalname).toLowerCase()
      const valid = file.mimetype.startsWith('video/') || ['.mp4', '.mov', '.webm', '.mkv', '.avi'].includes(extension)
      callback(valid ? null : new Error('只支持 MP4、MOV、WebM、MKV、AVI 视频文件'), valid)
    },
  })

  app.get('/api/health', (_request, response) => response.json({ ok: true }))

  app.get('/api/config', (_request, response) => {
    response.json(publicConfig(readConfig(dataDir)))
  })

  app.post('/api/config', (request, response, next) => {
    try {
      response.json(publicConfig(saveConfig(dataDir, request.body ?? {})))
    } catch (error) {
      error.statusCode = 400
      next(error)
    }
  })

  app.post('/api/collect', async (request, response, next) => {
    try {
      const category = String(request.body?.category ?? '').trim()
      if (!category) return response.status(400).json({ error: '请输入商品类目' })
      const filters = {
        category,
        range: ['7', '30'].includes(String(request.body?.range)) ? String(request.body.range) : '7',
        limit: Math.max(1, Math.min(30, Number(request.body?.limit) || 20)),
      }
      const videos = await collectDouyin(readConfig(dataDir), filters)
      response.json({ videos })
    } catch (error) {
      next(error)
    }
  })

  app.post('/api/videos/upload', upload.single('video'), (request, response) => {
    if (!request.file) return response.status(400).json({ error: '请选择要上传的视频' })
    const originalName = Buffer.from(request.file.originalname, 'latin1').toString('utf8')
    response.status(201).json({
      video: {
        id: randomUUID(),
        title: path.basename(originalName, path.extname(originalName)),
        author: '本地上传',
        url: '',
        cover: '',
        views: 0,
        likes: 0,
        productTitle: String(request.body?.category ?? ''),
        source: 'upload',
        selected: false,
        fileUrl: `/uploads/${request.file.filename}`,
      },
    })
  })

  const imagesDir = path.join(dataDir, 'images')
  fs.mkdirSync(imagesDir, { recursive: true })
  app.use('/media/images', express.static(imagesDir))
  const imageUpload = multer({
    storage: multer.diskStorage({
      destination: imagesDir,
      filename: (_request, file, callback) => {
        const extension = path.extname(file.originalname).toLowerCase().slice(0, 6) || '.png'
        callback(null, `${Date.now()}-${randomUUID()}${extension}`)
      },
    }),
    limits: { fileSize: 10 * 1024 * 1024, files: 9 },
    fileFilter: (_request, file, callback) => {
      const valid = ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)
      callback(valid ? null : new Error('只支持 JPEG、PNG、WebP 商品图片'), valid)
    },
  })

  app.get('/api/library', (_request, response, next) => {
    try { response.json(readLibrary(dataDir, demoPromptAssets)) } catch (error) { next(error) }
  })
  app.post('/api/library', (request, response, next) => {
    try { response.status(201).json(createAsset(dataDir, request.body ?? {}, demoPromptAssets)) } catch (error) { next(error) }
  })
  app.patch('/api/library/:id', (request, response, next) => {
    try { response.json(updateAsset(dataDir, request.params.id, request.body ?? {}, demoPromptAssets)) } catch (error) { next(error) }
  })
  app.delete('/api/library/:id', (request, response, next) => {
    try { deleteAsset(dataDir, request.params.id, demoPromptAssets); response.status(204).end() } catch (error) { next(error) }
  })
  app.get('/api/image-types', (_request, response, next) => {
    try { response.json(readLibrary(dataDir, demoPromptAssets).imageTypes) } catch (error) { next(error) }
  })
  app.post('/api/image-types', (request, response, next) => {
    try { response.status(201).json(addImageType(dataDir, request.body ?? {}, demoPromptAssets)) } catch (error) { next(error) }
  })
  app.post('/api/categories', (request, response, next) => {
    try { response.status(201).json(createCategory(dataDir, request.body ?? {}, demoPromptAssets)) } catch (error) { next(error) }
  })
  app.post('/api/products', (request, response, next) => {
    try { response.status(201).json(importProducts(dataDir, String(request.body?.category ?? ''), Array.isArray(request.body?.products) ? request.body.products : [])) } catch (error) { next(error) }
  })
  app.post('/api/products/collect', async (request, response, next) => {
    try {
      const category = String(request.body?.category ?? '').trim()
      if (!category) return response.status(400).json({ error: '请输入商品类目' })
      const platform = request.body?.platform === 'douyin' ? 'douyin' : 'taobao'
      const limit = Math.max(1, Math.min(50, Number(request.body?.limit) || 10))
      response.json({ products: await collectProducts(readConfig(dataDir), platform, { category, limit }) })
    } catch (error) { next(error) }
  })
  app.post('/api/products/resolve', async (request, response, next) => {
    try { response.json(await resolveProductLink(readConfig(dataDir), String(request.body?.url ?? ''), request.body?.platform === 'douyin' ? 'douyin' : 'taobao')) } catch (error) { next(error) }
  })
  app.delete('/api/products/:id', (request, response, next) => {
    try { removeProduct(dataDir, request.params.id, demoPromptAssets); response.status(204).end() } catch (error) { next(error) }
  })
  app.post('/api/analysis-runs', (request, response, next) => {
    try { response.status(201).json(createAnalysisRun(dataDir, request.body ?? {}, demoPromptAssets)) } catch (error) { next(error) }
  })
  app.post('/api/taobao/collect', async (request, response, next) => {
    try {
      const category = String(request.body?.category ?? '').trim()
      if (!category) return response.status(400).json({ error: '请输入商品类目' })
      const limit = Math.max(1, Math.min(50, Number(request.body?.limit) || 10))
      const products = await collectTaobao(readConfig(dataDir), { category, limit })
      response.json({ products })
    } catch (error) { next(error) }
  })
  app.post('/api/images/upload', imageUpload.array('images', 9), (request, response) => {
    if (!request.files?.length) return response.status(400).json({ error: '请选择商品图片' })
    response.status(201).json({ images: request.files.map((file) => ({
      id: randomUUID(), filename: file.originalname, fileUrl: `/media/images/${file.filename}`, publicUrl: `/media/images/${file.filename}`,
    })) })
  })
  app.post('/api/image-analysis', async (request, response, next) => {
    try {
      const products = request.body?.products
      if (!Array.isArray(products) || products.length < 1 || products.length > 50) return response.status(400).json({ error: '每次分析需要选择 1—50 个商品' })
      const inputs = products.map((product) => ({
        id: String(product.id), title: String(product.title ?? ''), url: String(product.url ?? ''), sales: product.sales,
        productText: String(product.productText ?? ''),
        images: Array.isArray(product.images) ? product.images.slice(0, 9).map((image) => {
          const localUrl = image.fileUrl ?? (String(image.url ?? '').startsWith('/media/images/') ? String(image.url) : '')
          if (localUrl) {
            const filePath = path.join(imagesDir, path.basename(String(localUrl)))
            if (!fs.existsSync(filePath)) throw Object.assign(new Error('本地商品图片不存在'), { statusCode: 404 })
            return { filePath, publicUrl: String(image.publicUrl ?? localUrl) }
          }
          return { url: String(image.url ?? ''), publicUrl: String(image.publicUrl ?? image.url ?? '') }
        }) : [],
      }))
      const config = readConfig(dataDir)
      const { isOllamaConfig, ensureOllamaReady } = await import('./ollama.mjs')
      if (isOllamaConfig(config)) await ensureOllamaReady(config)
      else if (!config.apiKey || !config.baseUrl || !config.visionModel) return response.status(400).json({ error: '本地视觉模型未就绪，请启动 Ollama；远程接口则需在模型设置中配置。' })
      const { analyzeImageWorkspace } = await import('./image-analysis.mjs')
      const result = await analyzeImageWorkspace({ products: inputs, category: String(request.body?.category ?? ''), config })
      response.json(result)
    } catch (error) { next(error) }
  })

  app.post('/api/analyze', async (request, response, next) => {
    try {
      const videos = request.body?.videos
      if (!Array.isArray(videos) || videos.length < 1 || videos.length > 3) {
        return response.status(400).json({ error: '每次请选择 1—3 条视频进行分析' })
      }
      const missingFile = videos.find((video) => !video.fileUrl)
      if (missingFile) {
        return response.status(400).json({ error: `“${missingFile.title || '参考视频'}”只有链接，尚无本地视频文件。请上传原视频后再分析。` })
      }
      const inputs = videos.map((video) => {
        const filename = path.basename(String(video.fileUrl))
        const filePath = path.join(uploadsDir, filename)
        if (!fs.existsSync(filePath)) throw Object.assign(new Error(`找不到视频文件：${video.title}`), { statusCode: 404 })
        return { id: String(video.id), title: String(video.title), filePath }
      })
      const config = readConfig(dataDir)
      if (!config.apiKey || !config.baseUrl || !config.visionModel) {
        return response.status(400).json({ error: '请先在“模型设置”中填写 API 地址、API Key 和视觉模型。' })
      }
      const { analyzeWorkspace } = await import('./ai.mjs')
      const result = await analyzeWorkspace({
        category: String(request.body?.category ?? ''),
        videos: inputs,
        config,
        framesDir,
      })
      response.json(result)
    } catch (error) {
      next(error)
    }
  })

  if (serveStatic) {
    const distDir = fileURLToPath(new URL('../dist', import.meta.url))
    app.use(express.static(distDir))
    app.use((request, response, next) => {
      if (request.method !== 'GET' || request.path.startsWith('/api/')) return next()
      response.sendFile(path.join(distDir, 'index.html'))
    })
  }

  app.use((error, _request, response, _next) => {
    const status = error.statusCode || (error instanceof multer.MulterError ? 400 : 500)
    const message = status === 500 && error.code !== 'LIMIT_FILE_SIZE'
      ? (error.message || '本地服务发生错误')
      : error.code === 'LIMIT_FILE_SIZE' ? '视频不能超过 500 MB' : error.message
    response.status(status).json({ error: message })
  })

  return app
}
