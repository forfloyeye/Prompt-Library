import { useMemo, useRef, useState } from 'react'
import { BarChart3, Check, ChevronDown, ChevronUp, Copy, FileImage, ImagePlus, Layers, Link2, LoaderCircle, Plus, Save, Search, ShoppingBag, Sparkles, Upload } from 'lucide-react'
import { createDemoAnalysisResult, demoProducts } from '@/data/imageDemo'
import type { ImageAnalysisResult, ProductReference, PromptAsset } from '@/types/image'
import type { useLibrary } from '@/hooks/useLibrary'

type Library = ReturnType<typeof useLibrary>
type LocalImage = { fileUrl: string; publicUrl: string }
type ProductDraft = ProductReference & { localImages?: LocalImage[] }
type AggregateScene = 'AI 主图' | 'AI 详情图'

export function ImageAnalysis({ library, onDone }: { library: Library; onDone: () => void }) {
  const [category, setCategory] = useState('')
  const [products, setProducts] = useState<ProductDraft[]>([])
  const [result, setResult] = useState<ImageAnalysisResult | null>(null)
  const [activeScene, setActiveScene] = useState<AggregateScene>('AI 主图')
  const [manualOpen, setManualOpen] = useState(false)
  const [manual, setManual] = useState({ title: '', url: '', productText: '' })
  const [localImages, setLocalImages] = useState<LocalImage[]>([])
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [savedIds, setSavedIds] = useState<string[]>([])
  const [copiedId, setCopiedId] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)

  const sceneCandidates = useMemo(() => result?.candidates.filter((candidate) => candidate.scene === activeScene) ?? [], [result, activeScene])
  const grouped = useMemo(() => {
    const groups = new Map<string, PromptAsset[]>()
    sceneCandidates.forEach((candidate) => groups.set(candidate.imageType, [...(groups.get(candidate.imageType) ?? []), candidate]))
    return [...groups.entries()]
  }, [sceneCandidates])

  const loadDemo = () => {
    setCategory('保温杯'); setProducts(demoProducts); setResult(null); setError(''); setNotice('已载入 10 个商品示例，可体验逐商品分析与类目聚合。')
  }
  const collect = async () => {
    if (!category.trim()) return setError('先输入商品类目或商品名，例如“保温杯”。')
    setBusy('collect'); setError(''); setNotice('')
    try {
      const response = await fetch('/api/taobao/collect', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ category }) })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || '淘宝采集失败')
      if (payload.products.length !== 10) throw new Error(`采集服务返回 ${payload.products.length} 个商品，类目聚合需要恰好 10 个。`)
      setProducts(payload.products); setResult(null); setNotice('已采集综合排名前 10 个商品，准备逐商品分析。')
    } catch (reason) { setError(reason instanceof Error ? reason.message : '采集失败') } finally { setBusy('') }
  }
  const uploadImages = async (files: FileList | null) => {
    if (!files?.length) return
    if (files.length + localImages.length > 9) return setError('每个商品最多上传 9 张图片。')
    const body = new FormData(); Array.from(files).forEach((file) => body.append('images', file))
    setBusy('upload'); setError('')
    try {
      const response = await fetch('/api/images/upload', { method: 'POST', body })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || '图片上传失败')
      setLocalImages((current) => [...current, ...payload.images]); setNotice(`已上传 ${payload.images.length} 张商品图片。`)
    } catch (reason) { setError(reason instanceof Error ? reason.message : '上传失败') } finally { setBusy(''); if (fileInput.current) fileInput.current.value = '' }
  }
  const addManual = () => {
    if (products.length >= 10) return setError('已达到 10 个参考商品。')
    if (!manual.title.trim() && !manual.productText.trim()) return setError('请至少填写商品标题或商品文案。')
    const product: ProductDraft = {
      id: crypto.randomUUID(), title: manual.title.trim() || `${category || '商品'}参考商品 ${products.length + 1}`, url: manual.url.trim(), shop: '手动添加',
      mainImage: localImages[0]?.publicUrl ?? '', detailImages: localImages.slice(1).map((image) => image.publicUrl), productText: manual.productText.trim(), source: 'manual', selected: true, localImages,
    }
    setProducts((current) => [...current, product]); setManual({ title: '', url: '', productText: '' }); setLocalImages([]); setResult(null); setError(''); setNotice(`已添加 ${products.length + 1}/10 个商品。`)
  }

  const analyse = async () => {
    if (products.length !== 10) return setError(`当前有 ${products.length} 个商品，还需要 ${10 - products.length} 个才能进行类目聚合。`)
    setBusy('analyse'); setError(''); setNotice('')
    try {
      let output: ImageAnalysisResult
      if (products.every((product) => product.source === 'example')) {
        await new Promise((resolve) => window.setTimeout(resolve, 1000)); output = createDemoAnalysisResult()
      } else {
        const response = await fetch('/api/image-analysis', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ category, products: products.map((product) => ({
            id: product.id, title: product.title, url: product.url, sales: product.sales, productText: product.productText,
            images: product.localImages?.length ? product.localImages : [
              ...(product.mainImage ? [{ url: product.mainImage, publicUrl: product.mainImage }] : []),
              ...product.detailImages.map((url) => ({ url, publicUrl: url })),
            ],
          })) }),
        })
        const payload = await response.json()
        if (!response.ok) throw new Error(payload.error || '图文分析失败')
        output = payload
      }
      setResult(output); setSavedIds([]); setNotice('10 个商品已逐个分析，并完成主图与详情图的二次聚合。')
    } catch (reason) { setError(reason instanceof Error ? reason.message : '分析失败') } finally { setBusy('') }
  }

  const saveCandidate = async (candidate: PromptAsset) => {
    setBusy(`save-${candidate.id}`); setError('')
    try { await library.createAsset(candidate); setSavedIds((current) => [...current, candidate.id]); setNotice(`“${candidate.name}”已作为草稿入库。`) } catch (reason) { setError(reason instanceof Error ? reason.message : '保存失败') } finally { setBusy('') }
  }
  const saveAll = async () => { if (result) for (const candidate of result.candidates) if (!savedIds.includes(candidate.id)) await saveCandidate(candidate) }
  const copy = async (id: string, text: string) => { await navigator.clipboard.writeText(text); setCopiedId(id); window.setTimeout(() => setCopiedId(''), 1500) }

  return (
    <div className="space-y-5">
      <div><h1 className="text-xl font-semibold text-slate-900">类目商品图文分析</h1><p className="mt-1 text-xs text-slate-500">采集前 10 个商品，逐个提取提示词，再归纳为主图与详情图类目资产</p></div>
      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">{error}</div>}
      {notice && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700">{notice}</div>}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-5 py-4"><h2 className="text-sm font-semibold text-slate-800">1. 搜索并采集前 10 个商品</h2><p className="mt-1 text-[11px] text-slate-400">采集标题、主图、详情图与详情文案；销量仅用于参考排序，不代表创意质量</p></div>
        <div className="p-5">
          <div className="flex gap-2"><div className="relative flex-1"><Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={category} onChange={(event) => setCategory(event.target.value)} placeholder="输入商品类目或商品名，例如：保温杯" className="input-admin h-10 pl-10" /></div><button type="button" disabled={busy === 'collect'} onClick={() => void collect()} className="flex h-10 items-center gap-2 rounded-xl bg-blue-600 px-4 text-xs font-medium text-white shadow-sm shadow-blue-200 hover:bg-blue-700">{busy === 'collect' ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}采集前 10 商品</button></div>
          <div className="mt-3 flex items-center justify-between"><button type="button" onClick={() => setManualOpen(!manualOpen)} className="flex items-center gap-1 text-[11px] text-slate-500 hover:text-blue-600">{manualOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}手动添加商品与图片</button><button type="button" onClick={loadDemo} className="text-[11px] font-medium text-blue-600">载入示例</button></div>
          {manualOpen && <div className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="grid grid-cols-2 gap-3"><input value={manual.title} onChange={(event) => setManual({ ...manual, title: event.target.value })} placeholder="商品标题" className="input-admin" /><div className="relative"><Link2 className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" /><input value={manual.url} onChange={(event) => setManual({ ...manual, url: event.target.value })} placeholder="商品链接（可选）" className="input-admin pl-8" /></div></div>
            <textarea value={manual.productText} onChange={(event) => setManual({ ...manual, productText: event.target.value })} rows={3} placeholder="粘贴商品卖点、详情文案等" className="input-admin resize-none" />
            <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={(event) => void uploadImages(event.target.files)} />
            <div className="flex items-center justify-between"><div className="flex items-center gap-2"><button type="button" disabled={busy === 'upload'} onClick={() => fileInput.current?.click()} className="flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-[11px] text-slate-600"><Upload className="h-3.5 w-3.5" />{busy === 'upload' ? '上传中' : '上传主图/详情图'}</button><span className="text-[10px] text-slate-400">已选 {localImages.length}/9 张</span></div><button type="button" onClick={addManual} className="flex h-8 items-center gap-1 rounded-lg bg-slate-800 px-3 text-[11px] text-white"><Plus className="h-3.5 w-3.5" />添加商品</button></div>
          </div>}
        </div>
        {products.length > 0 && <div className="border-t border-slate-100 px-5 py-4"><div className="mb-3 flex items-center justify-between"><p className="text-xs font-medium text-slate-600">参考商品 <span className="ml-2 text-blue-600">{products.length}/10</span></p><span className="text-[10px] text-slate-400">全部参与分析与归纳</span></div><div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-5">{products.map((product, index) => <article key={product.id} className="flex gap-3 border border-slate-200 bg-white p-3"><div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-100">{product.mainImage ? <img src={product.mainImage} alt={product.title} className="h-full w-full object-cover" /> : <FileImage className="m-4 h-8 w-8 text-slate-300" />}</div><div className="min-w-0"><p className="text-[9px] font-medium text-blue-500">商品 {String(index + 1).padStart(2, '0')}</p><h3 className="mt-1 line-clamp-2 text-[11px] font-medium leading-4 text-slate-700">{product.title}</h3><p className="mt-1 flex items-center gap-1 text-[9px] text-slate-400"><ShoppingBag className="h-3 w-3" />{product.sales ? `已售 ${product.sales.toLocaleString()}` : product.shop}</p></div></article>)}</div></div>}
        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/50 px-5 py-4"><p className="text-[11px] text-slate-500">{products.length === 10 ? '已满足 10 商品分析条件，将自动覆盖主图与详情图全部类型' : `还需添加 ${10 - products.length} 个商品`}</p><button type="button" disabled={busy === 'analyse' || products.length !== 10} onClick={() => void analyse()} className="flex h-10 items-center gap-2 rounded-xl bg-blue-600 px-5 text-xs font-medium text-white shadow-sm shadow-blue-200 hover:bg-blue-700 disabled:opacity-50">{busy === 'analyse' ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}开始 10 商品分析与类目聚合</button></div>
      </section>

      {result && <>
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white"><div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><div><h2 className="text-sm font-semibold text-slate-800">2. 逐商品分析与提示词草稿</h2><p className="mt-1 text-[10px] text-slate-400">先独立理解每个商品，再将 10 份结果交给二次归纳</p></div><span className="rounded-lg bg-blue-50 px-2.5 py-1 text-[10px] font-medium text-blue-700">{result.analyses.length} 份分析</span></div><div className="grid gap-4 p-5 xl:grid-cols-2">{result.analyses.map((analysis, index) => <article key={analysis.productId} className="border border-slate-200 p-4"><div className="flex items-center justify-between"><p className="text-xs font-semibold text-slate-700">商品 {String(index + 1).padStart(2, '0')}</p><span className="text-[9px] text-slate-400">{analysis.audience}</span></div><p className="mt-2 text-[11px] leading-5 text-slate-600">{analysis.productSummary}</p><p className="mt-2 text-[10px] leading-5 text-slate-400">{analysis.composition} · {analysis.lighting}</p><div className="mt-3 rounded-lg bg-slate-50 p-3"><p className="mb-1 text-[9px] font-medium text-slate-500">提示词草稿</p><p className="font-mono text-[10px] leading-5 text-slate-600">{analysis.extractedPrompt}</p></div></article>)}</div></section>

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><div><h2 className="text-sm font-semibold text-slate-800">3. 类目聚合提示词</h2><p className="mt-1 text-[10px] text-slate-400">归属于「{category}」，每种图片类型固定 3 条，保存后为草稿</p></div><div className="flex gap-2"><button type="button" onClick={() => void saveAll()} className="flex h-8 items-center gap-1.5 rounded-lg border border-blue-200 px-3 text-[11px] font-medium text-blue-600"><Save className="h-3.5 w-3.5" />全部入库</button><button type="button" onClick={onDone} className="flex h-8 items-center rounded-lg bg-slate-800 px-3 text-[11px] text-white">返回资产库</button></div></div>
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/50 px-5 py-3"><div className="flex gap-1 rounded-xl bg-slate-100 p-1">{(['AI 主图', 'AI 详情图'] as AggregateScene[]).map((scene) => <button key={scene} type="button" onClick={() => setActiveScene(scene)} className={`rounded-lg px-4 py-2 text-[11px] font-medium transition ${activeScene === scene ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-500'}`}>{scene} · {result.candidates.filter((candidate) => candidate.scene === scene).length} 条</button>)}</div><div className="flex items-center gap-3 text-[10px] text-slate-400"><span className="flex items-center gap-1"><Layers className="h-3.5 w-3.5" />{grouped.length} 种类型</span><span className="flex items-center gap-1"><BarChart3 className="h-3.5 w-3.5" />每类 3 条</span></div></div>
          <div className="space-y-6 p-5">{grouped.map(([type, candidates]) => <div key={type}><div className="mb-3 flex items-center gap-2"><h3 className="text-xs font-semibold text-slate-800">{type}</h3><span className="rounded bg-slate-100 px-2 py-0.5 text-[9px] text-slate-500">{candidates.length} 条提示词</span><div className="h-px flex-1 bg-slate-100" /></div><div className="grid gap-3 2xl:grid-cols-3">{candidates.map((candidate) => <article key={candidate.id} className="flex flex-col border border-slate-200 p-4"><div className="flex items-start justify-between gap-3"><h4 className="text-xs font-semibold leading-5 text-slate-800">{candidate.name}</h4><button type="button" title="复制提示词" onClick={() => void copy(candidate.id, candidate.basePrompt)} className="shrink-0 text-slate-400 hover:text-blue-600">{copiedId === candidate.id ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}</button></div><p className="mt-2 text-[10px] leading-5 text-slate-500">{candidate.summary}</p><p className="mt-3 flex-1 rounded-lg bg-slate-50 p-3 font-mono text-[10px] leading-5 text-slate-600">{candidate.basePrompt}</p><button type="button" disabled={savedIds.includes(candidate.id) || busy === `save-${candidate.id}`} onClick={() => void saveCandidate(candidate)} className={`mt-3 flex h-8 items-center justify-center gap-1.5 rounded-lg text-[11px] font-medium ${savedIds.includes(candidate.id) ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-600 text-white hover:bg-blue-700'}`}>{savedIds.includes(candidate.id) ? <Check className="h-3.5 w-3.5" /> : <ImagePlus className="h-3.5 w-3.5" />}{savedIds.includes(candidate.id) ? '已入库' : '保存到资产库'}</button></article>)}</div></div>)}</div>
        </section>
      </>}
    </div>
  )
}
