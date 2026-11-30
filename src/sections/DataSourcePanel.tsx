import { useState } from 'react'
import { CheckCircle2, ExternalLink, FileImage, Link2, Plus, Search, ShoppingBag, Trash2 } from 'lucide-react'
import type { AnalysisRun, CategoryProduct, ProductReference } from '@/types/image'

export function DataSourcePanel({ category, products, runs, onAnalyse, onImport, onRemove }: {
  category: string
  products: CategoryProduct[]
  runs: AnalysisRun[]
  onAnalyse: () => void
  onImport: (input: Partial<ProductReference>) => Promise<unknown>
  onRemove: (id: string) => Promise<void>
}) {
  const [importOpen, setImportOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')
  const add = async () => {
    if (!title.trim() && !url.trim()) return setError('请填写商品标题或链接')
    try {
      await onImport({ id: crypto.randomUUID(), title: title.trim() || `${category}链接商品`, url: url.trim(), shop: '链接导入', mainImage: '', detailImages: [], productText: '', source: 'manual', selected: true })
      setTitle(''); setUrl(''); setImportOpen(false); setError('')
    } catch (reason) { setError(reason instanceof Error ? reason.message : '导入失败') }
  }
  const latest = products.map((product) => product.lastAnalyzedAt).filter(Boolean).sort().at(-1)

  return <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
    <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><div><h2 className="text-sm font-semibold text-slate-800">商品管理（数据源）</h2><p className="mt-1 text-[10px] text-slate-400">管理「{category}」后续分析使用的商品，移除不会影响历史提示词证据</p></div><div className="flex gap-2"><button type="button" onClick={() => setImportOpen(!importOpen)} className="flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-[11px] text-slate-600"><Link2 className="h-3.5 w-3.5" />链接导入</button><button type="button" onClick={onAnalyse} className="flex h-8 items-center gap-1.5 rounded-lg bg-blue-600 px-3 text-[11px] font-medium text-white"><Plus className="h-3.5 w-3.5" />{runs.length ? '追加分析提示词' : '分析并生成提示词'}</button></div></div>
    {importOpen && <div className="flex gap-2 border-b border-slate-100 bg-slate-50 p-4"><input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="商品标题" className="input-admin" /><input value={url} onChange={(event) => setUrl(event.target.value)} placeholder="商品链接" className="input-admin" /><button type="button" onClick={() => void add()} className="shrink-0 rounded-lg bg-slate-800 px-4 text-[11px] text-white">导入</button>{error && <p className="self-center text-[10px] text-rose-600">{error}</p>}</div>}
    <div className="grid grid-cols-3 gap-3 border-b border-slate-100 px-5 py-3"><MiniStat label="有效商品" value={products.length} /><MiniStat label="有图片商品" value={products.filter((product) => product.mainImage || product.detailImages.length).length} /><MiniStat label="最近分析" value={latest ? new Date(latest).toLocaleDateString('zh-CN') : '—'} /></div>
    {products.length ? <div className="divide-y divide-slate-100">{products.map((product) => <div key={product.id} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50"><div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-100 bg-slate-50">{product.mainImage ? <img src={product.mainImage} alt={product.title} className="h-full w-full object-cover" /> : <FileImage className="m-3 h-6 w-6 text-slate-300" />}</div><div className="min-w-0 flex-1"><p className="truncate text-xs font-medium text-slate-700">{product.title}</p><div className="mt-1 flex items-center gap-3 text-[9px] text-slate-400"><span>{product.shop || product.source}</span>{product.sales && <span className="flex items-center gap-1"><ShoppingBag className="h-3 w-3" />已售 {product.sales.toLocaleString()}</span>}<span>{product.detailImages.length + (product.mainImage ? 1 : 0)} 张图片</span></div></div><span className="flex items-center gap-1 text-[9px] text-emerald-600"><CheckCircle2 className="h-3.5 w-3.5" />有效</span><span className="text-[9px] text-slate-400">{product.lastAnalyzedAt ? `分析于 ${new Date(product.lastAnalyzedAt).toLocaleDateString('zh-CN')}` : '尚未分析'}</span>{product.url && <button type="button" title="查看商品" onClick={() => window.open(product.url, '_blank', 'noopener,noreferrer')} className="text-slate-400 hover:text-blue-600"><ExternalLink className="h-3.5 w-3.5" /></button>}<button type="button" title="移除商品" onClick={() => { if (window.confirm('移除后不再参与后续分析，历史记录仍保留。')) void onRemove(product.id) }} className="rounded-lg p-1.5 text-slate-300 hover:bg-rose-50 hover:text-rose-500"><Trash2 className="h-3.5 w-3.5" /></button></div>)}</div> : <div className="flex h-52 flex-col items-center justify-center text-center"><Search className="h-6 w-6 text-slate-300" /><p className="mt-3 text-xs font-medium text-slate-600">还没有商品数据源</p><p className="mt-1 text-[10px] text-slate-400">通过链接导入，或进入分析页采集候选商品并确认</p></div>}
  </section>
}

function MiniStat({ label, value }: { label: string; value: string | number }) { return <div className="rounded-xl bg-slate-50 px-3 py-2"><p className="text-[9px] text-slate-400">{label}</p><p className="mt-1 text-xs font-semibold text-slate-700">{value}</p></div> }
