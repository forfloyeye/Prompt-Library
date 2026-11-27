export async function collectDouyin(config, filters, fetcher = fetch) {
  if (!config.collectorUrl) {
    const error = new Error('尚未配置抖音采集服务。请先在“模型设置”中接入采集地址，或使用视频链接/本地上传。')
    error.statusCode = 503
    throw error
  }

  const response = await fetcher(config.collectorUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(filters),
    signal: AbortSignal.timeout(30000),
  })
  if (!response.ok) {
    const error = new Error(`抖音采集服务返回 ${response.status}，请检查服务配置`)
    error.statusCode = 502
    throw error
  }
  const payload = await response.json()
  if (!Array.isArray(payload.videos)) throw new Error('采集服务需要返回 videos 数组')
  return payload.videos.slice(0, filters.limit).map((video, index) => ({
    id: String(video.id ?? `${Date.now()}-${index}`),
    title: String(video.title ?? '无标题视频'),
    author: String(video.author ?? '未知达人'),
    url: String(video.url ?? ''),
    cover: String(video.cover ?? ''),
    views: Number(video.views ?? 0),
    likes: Number(video.likes ?? 0),
    sales: video.sales == null ? undefined : Number(video.sales),
    productTitle: String(video.productTitle ?? ''),
    publishedAt: String(video.publishedAt ?? ''),
    fileUrl: video.fileUrl ? String(video.fileUrl) : undefined,
  }))
}
