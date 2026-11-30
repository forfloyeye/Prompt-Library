import { describe, expect, it, vi } from 'vitest'
import { collectProducts, resolveProductLink } from '../server/product-source.mjs'

describe('platform product sources', () => {
  it('collects from the selected platform and normalizes product fields', async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ products: [{ id: 'p1', title: '保温杯', mainImage: '/main.png' }] }) })
    const products = await collectProducts({ collectorUrl: 'https://collector.example.com/douyin' }, 'douyin', { category: '保温杯', limit: 10 }, fetcher)
    expect(products[0].source).toBe('douyin')
    expect(JSON.parse(fetcher.mock.calls[0][1].body)).toMatchObject({ platform: 'douyin', category: '保温杯', limit: 10 })
  })

  it('resolves title and main image from a product link without manual form fields', async () => {
    const html = '<html><head><meta property="og:title" content="轻量保温杯"><meta property="og:image" content="https://img.example.com/main.jpg"></head></html>'
    const fetcher = vi.fn().mockResolvedValue({ ok: true, text: async () => html })
    const product = await resolveProductLink({ browserDisabled: true }, 'https://item.taobao.com/item.htm?id=1', 'taobao', fetcher)
    expect(product.title).toBe('轻量保温杯')
    expect(product.mainImage).toBe('https://img.example.com/main.jpg')
    expect(product.source).toBe('taobao')
  })
})
