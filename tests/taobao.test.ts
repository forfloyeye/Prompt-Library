import { describe, expect, it, vi } from 'vitest'
import { collectTaobao } from '../server/taobao.mjs'

describe('collectTaobao', () => {
  it('requires a configured Taobao collector', async () => {
    await expect(collectTaobao({}, { category: '保温杯', limit: 20 })).rejects.toThrow('尚未配置淘宝采集服务')
  })

  it('returns normalized high-sales product references', async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ products: [{ id: 'p1', title: '保温杯', price: 99, sales: 20000, shop: '店铺', mainImage: 'https://img.example.com/1.jpg' }] }) })
    const products = await collectTaobao({ taobaoCollectorUrl: 'https://collector.example.com/taobao' }, { category: '保温杯', limit: 20 }, fetcher)
    expect(products[0]).toMatchObject({ id: 'p1', title: '保温杯', sales: 20000, source: 'taobao', selected: true })
    expect(JSON.parse(fetcher.mock.calls[0][1].body)).toEqual({ category: '保温杯', limit: 20, sort: 'sales' })
  })
})
