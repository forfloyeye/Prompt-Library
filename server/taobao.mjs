export async function collectTaobao(config, filters, fetcher = fetch) {
  if (!config.taobaoCollectorUrl) {
    const error = new Error('尚未配置淘宝采集服务。请在“模型设置”中接入，或手动添加商品信息和图片。')
    error.statusCode = 503
    throw error
  }
  const response = await fetcher(config.taobaoCollectorUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ category: filters.category, limit: filters.limit, sort: 'sales' }),
    signal: AbortSignal.timeout(30000),
  })
  if (!response.ok) throw new Error(`淘宝采集服务返回 ${response.status}`)
  const payload = await response.json()
  if (!Array.isArray(payload.products)) throw new Error('淘宝采集服务需要返回 products 数组')
  return payload.products.slice(0, filters.limit).map((product, index) => ({
    id: String(product.id ?? `${Date.now()}-${index}`),
    title: String(product.title ?? '无标题商品'),
    url: String(product.url ?? ''),
    price: product.price == null ? undefined : Number(product.price),
    sales: product.sales == null ? undefined : Number(product.sales),
    shop: String(product.shop ?? ''),
    mainImage: String(product.mainImage ?? ''),
    detailImages: Array.isArray(product.detailImages) ? product.detailImages.slice(0, 8).map(String) : [],
    productText: String(product.productText ?? ''),
    source: 'taobao',
    selected: index < 3,
  }))
}
