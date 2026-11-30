function normalizeProduct(product, platform, index = 0) {
  return {
    id: String(product.id ?? `${platform}-${Date.now()}-${index}`),
    title: String(product.title ?? product.productTitle ?? '未命名商品'),
    url: String(product.url ?? ''),
    price: product.price == null ? undefined : Number(product.price),
    sales: product.sales == null ? undefined : Number(product.sales),
    shop: String(product.shop ?? product.author ?? ''),
    mainImage: String(product.mainImage ?? product.cover ?? ''),
    detailImages: Array.isArray(product.detailImages) ? product.detailImages.map(String).slice(0, 8) : [],
    productText: String(product.productText ?? ''),
    source: platform,
    selected: true,
  }
}

export async function collectProducts(config, platform, filters, fetcher = fetch) {
  const collectorUrl = platform === 'taobao' ? config.taobaoCollectorUrl : config.collectorUrl
  if (!collectorUrl) throw new Error(`尚未配置${platform === 'taobao' ? '淘宝' : '抖音'}采集服务`)
  const response = await fetcher(collectorUrl, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...filters, platform, mode: 'search', sort: 'sales' }), signal: AbortSignal.timeout(30000),
  })
  if (!response.ok) throw new Error(`采集服务返回 ${response.status}`)
  const payload = await response.json()
  const products = payload.products ?? payload.videos
  if (!Array.isArray(products)) throw new Error('采集服务需要返回 products 数组')
  return products.slice(0, filters.limit).map((product, index) => normalizeProduct(product, platform, index))
}

export async function resolveProductLink(config, url, platform, fetcher = fetch) {
  const target = new URL(url)
  if (!['http:', 'https:'].includes(target.protocol)) throw new Error('商品链接必须使用 http/https')
  const inferredPlatform = /douyin|iesdouyin/.test(target.hostname) ? 'douyin' : platform
  const collectorUrl = inferredPlatform === 'taobao' ? config.taobaoCollectorUrl : config.collectorUrl
  if (collectorUrl) {
    const response = await fetcher(collectorUrl, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, platform: inferredPlatform, mode: 'detail' }), signal: AbortSignal.timeout(30000),
    })
    if (!response.ok) throw new Error(`商品解析服务返回 ${response.status}`)
    const payload = await response.json()
    const product = payload.product ?? payload.products?.[0]
    if (!product) throw new Error('采集服务未返回商品详情')
    return { ...normalizeProduct(product, inferredPlatform), url }
  }
  const response = await fetcher(url, { signal: AbortSignal.timeout(30000) })
  if (!response.ok) throw new Error(`商品页面返回 ${response.status}，请配置采集服务后重试`)
  const html = await response.text()
  const title = html.match(/<meta[^>]+(?:property|name)=["']og:title["'][^>]+content=["']([^"']+)["']/i)?.[1]
    ?? html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1]?.trim()
  if (!title) throw new Error('无法从链接解析商品标题，请在模型设置中配置对应平台采集服务')
  const mainImage = html.match(/<meta[^>]+(?:property|name)=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1] ?? ''
  return normalizeProduct({ title, mainImage, url }, inferredPlatform)
}
