const endpoint = 'http://127.0.0.1:10086/command'
const session = 'prompt-library-product-source'

async function command(action, args = {}) {
  const response = await fetch(endpoint, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, args, session }), signal: AbortSignal.timeout(15000),
  })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok || !payload.ok) throw new Error(payload.error || '本机浏览器连接不可用')
  return payload.data
}

const searchExtractor = `(() => {
  const seen = new Set()
  return Array.from(document.querySelectorAll('a[href]')).map((anchor) => {
    const text = (anchor.innerText || anchor.textContent || '').trim()
    const lines = text.split(/\\n+/).map((line) => line.trim()).filter(Boolean)
    const image = anchor.querySelector('img')
    return { href: anchor.href, text, lines, image: image?.currentSrc || image?.src || '' }
  }).filter((item) => /item\\.htm/.test(item.href) && item.image && item.lines.length > 3).map((item) => {
    let id = ''
    try { id = new URL(item.href).searchParams.get('id') || '' } catch {}
    const key = id || item.href
    if (seen.has(key)) return null
    seen.add(key)
    const price = item.text.match(/¥\\s*([\\d.]+)/)?.[1]
    const salesText = item.text.match(/([\\d.]+万?\\+?)人付款/)?.[1] || ''
    const sales = salesText.endsWith('万+') ? Math.round(parseFloat(salesText) * 10000) : salesText ? parseInt(salesText) : undefined
    return {
      id: key,
      title: item.lines[0],
      url: id ? new URL(item.href).origin + new URL(item.href).pathname + '?id=' + id : item.href,
      price: price ? Number(price) : undefined,
      sales: Number.isFinite(sales) ? sales : undefined,
      shop: item.lines.find((line) => /旗舰店|专营店|专卖店|杂货社|店铺/.test(line)) || '',
      mainImage: item.image,
      detailImages: [],
      productText: item.text,
      source: 'taobao',
      selected: true,
    }
  }).filter(Boolean)
})()`

const detailExtractor = `(() => {
  const images = Array.from(document.images).map((img) => ({ src: img.currentSrc || img.src, width: img.naturalWidth, height: img.naturalHeight }))
    .filter((img) => img.src && /alicdn\\.com/.test(img.src) && !/qrcode|codecdn|avatar|logo|tps-/.test(img.src))
  const unique = [...new Map(images.map((img) => [img.src, img])).values()]
  const main = unique.find((img) => /item_pic/.test(img.src)) || unique.find((img) => img.width >= 1000 && img.height >= 1000) || unique.find((img) => img.width >= 500 && img.height >= 500)
  const text = document.body.innerText || ''
  return {
    title: document.title.replace(/[-_]?(淘宝网|天猫)$/,'').trim(),
    text: text.slice(0, 10000),
    mainImage: main?.src || '',
    detailImages: unique.filter((img) => img.width >= 700 && img.height >= 700).map((img) => img.src).filter((src) => src !== main?.src).slice(0, 8),
    price: text.match(/(?:券后价|补贴后|优惠价|售价|优惠前)\\s*[¥￥]\\s*([\\d.]+)/)?.[1],
    salesText: text.match(/([\\d.]+万?\\+?)人付款/)?.[1] || '',
    shop: text.split(/\\n+/).map((line) => line.trim()).find((line) => /旗舰店|专营店|专卖店|杂货社|店铺/.test(line)) || Array.from(document.querySelectorAll('a')).map((link) => link.textContent.trim()).find((line) => /旗舰店|专营店|专卖店|杂货社/.test(line)) || '',
  }
})()`

async function waitForValue(code, validate) {
  let value
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const result = await command('evaluate', { code })
    value = result.value
    if (validate(value)) return value
    await new Promise((resolve) => setTimeout(resolve, 800))
  }
  throw new Error('等待淘宝页面加载超时')
}

export async function collectTaobaoWithBrowser({ category, limit }) {
  const url = `https://s.taobao.com/search?q=${encodeURIComponent(category)}`
  await command('navigate', { url, newTab: true, group_title: 'Prompt Library 商品采集' })
  const products = await waitForValue(searchExtractor, (value) => Array.isArray(value) && value.length > 0)
  return products.slice(0, limit)
}

export async function resolveProductWithBrowser(url, platform = 'taobao') {
  await command('navigate', { url, newTab: true, group_title: 'Prompt Library 商品采集' })
  const detail = await waitForValue(detailExtractor, (value) => value?.title && value.title !== '淘宝网')
  const sales = detail.salesText.endsWith('万+') ? Math.round(parseFloat(detail.salesText) * 10000) : detail.salesText ? parseInt(detail.salesText) : undefined
  return {
    id: new URL(url).searchParams.get('id') || `browser-${Date.now()}`,
    title: detail.title,
    url,
    price: detail.price ? Number(detail.price) : undefined,
    sales: Number.isFinite(sales) ? sales : undefined,
    shop: detail.shop,
    mainImage: detail.mainImage,
    detailImages: detail.detailImages,
    productText: detail.text,
    source: platform,
    selected: true,
  }
}
