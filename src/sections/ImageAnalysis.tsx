import { useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, ChevronUp, Copy, FileImage, ImagePlus, Layers, Link2, LoaderCircle, Plus, Save, Search, ShoppingBag, Sparkles, Trash2, Upload } from 'lucide-react'
import { createDemoAnalysisResult, demoProducts } from '@/data/imageDemo'
import type { ImageAnalysisResult, ProductReference, PromptAsset } from '@/types/image'
import type { useLibrary } from '@/hooks/useLibrary'

type Library = ReturnType<typeof useLibrary>
type LocalImage = { fileUrl: string; publicUrl: string }
type ProductDraft = ProductReference & { localImages?: LocalImage[] }
type AggregateScene = 'AI 主图' | 'AI 详情图'

export function ImageAnalysis({ library, onDone }: { library: Library; onDone: () => void }) {
  const [category, setCategory] = useState(() => localStorage.getItem('prompt-library.analysis-category') || '')
  const [collectLimit, setCollectLimit] = useState(10)
  const [candidateProducts, setCandidateProducts] = useState<ProductDraft[]>([])
  const [excludedIds, setExcludedIds] = useState<string[]>([])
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

  const sourceProducts = library.products.filter((product) => product.category === category)
  const analysisProducts = sourceProducts.filter((product) => !excludedIds.includes(product.id))
  const sceneCandidates = useMemo(() => result?.candidates.filter((candidate) => candidate.scene === activeScene) ?? [], [result, activeScene])
  const grouped = useMemo(() => {
    const groups = new Map<string, PromptAsset[]>()
    sceneCandidates.forEach((candidate) => groups.set(candidate.imageType, [...(groups.get(candidate.imageType) ?? []), candidate]))
    return [...groups.entries()]
  }, [sceneCandidates])

  const loadDemo = () => { setCategory('保温杯'); setCandidateProducts(demoProducts); setResult(null); setError(''); setNotice('已采集 10 个示例候选商品，请确认加入数据源。') }
  const collect = async () => {
    if (!category.trim()) return setError('先输入商品类目或商品名。')
    setBusy('collect'); setError(''); setNotice('')
    try {
      const response = await fetch('/api/taobao/collect', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ category, limit: collectLimit }) })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || '淘宝采集失败')
      setCandidateProducts(payload.products); setResult(null); setNotice(`已采集 ${payload.products.length} 个候选商品，请勾选确认后加入数据源。`)
    } catch (reason) { setError(reason instanceof Error ? reason.message : '采集失败') } finally { setBusy('') }
  }
  const toggleCandidate = (id: string) => setCandidateProducts((current) => current.map((product) => product.id === id ? { ...product, selected: !product.selected } : product))
  const confirmCandidates = async () => {
    const selected = candidateProducts.filter((product) => product.selected)
    if (!selected.length) return setError('请至少勾选 1 个候选商品。')
    setBusy('confirm'); setError('')
    try {
      const imported = await library.importProducts(category, selected)
      setCandidateProducts((current) => current.filter((product) => !product.selected))
      setNotice(imported.length ? `已确认 ${imported.length} 个商品加入「${category}」数据源。` : '所选商品已存在，未重复添加。')
    } catch (reason) { setError(reason instanceof Error ? reason.message : '加入数据源失败') } finally { setBusy('') }
  }
  const uploadImages = async (files: FileList | null) => {
    if (!files?.length) return
    if (files.length + localImages.length > 9) return setError('每个商品最多上传 9 张图片。')
    const body = new FormData(); Array.from(files).forEach((file) => body.append('images', file))
    setBusy('upload'); setError('')
    try {
      const response = await fetch('/api/images/upload', { method: 'POST', body }); const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || '图片上传失败')
      setLocalImages((current) => [...current, ...payload.images]); setNotice(`已上传 ${payload.images.length} 张商品图片。`)
    } catch (reason) { setError(reason instanceof Error ? reason.message : '上传失败') } finally { setBusy(''); if (fileInput.current) fileInput.current.value = '' }
  }
  const addManual = async () => {
    if (!manual.title.trim() && !manual.productText.trim()) return setError('请至少填写商品标题或商品文案。')
    if (!category.trim()) return setError('请先填写商品所属类目。')
    const product: ProductDraft = {
      id: crypto.randomUUID(), title: manual.title.trim() || `${category}参考商品`, url: manual.url.trim(), shop: '链接导入',
      mainImage: localImages[0]?.publicUrl ?? '', detailImages: localImages.slice(1).map((image) => image.publicUrl), productText: manual.productText.trim(), source: 'manual', selected: true, localImages,
    }
    setBusy('manual')
    try { await library.importProducts(category, [product]); setManual({ title: '', url: '', productText: '' }); setLocalImages([]); setNotice('商品已加入数据源，默认参与下次分析。'); setError('') } catch (reason) { setError(reason instanceof Error ? reason.message : '导入失败') } finally { setBusy('') }
  }
  const removeSource = async (id: string) => {
    if (!window.confirm('移除后该商品不再参与后续分析，历史提示词的参考记录仍会保留。')) return
    try { await library.removeProduct(id); setExcludedIds((current) => current.filter((item) => item !== id)); setNotice('商品已移出数据源，不会影响历史分析记录。') } catch (reason) { setError(reason instanceof Error ? reason.message : '移除失败') }
  }

  const analyse = async () => {
    if (!analysisProducts.length) return setError('请先添加并勾选需要分析的商品。')
    setBusy('analyse'); setError(''); setNotice('')
    try {
      let output: ImageAnalysisResult
      if (analysisProducts.every((product) => product.source === 'example')) {
        await new Promise((resolve) => window.setTimeout(resolve, 1000)); output = createDemoAnalysisResult()
      } else {
        const response = await fetch('/api/image-analysis', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ category, products: analysisProducts.map((product) => ({
            id: product.id, title: product.title, url: product.url, sales: product.sales, productText: product.productText,
            images: [
              ...(product.mainImage ? [{ url: product.mainImage, publicUrl: product.mainImage }] : []),
              ...product.detailImages.map((url) => ({ url, publicUrl: url })),
            ],
          })) }),
        })
        const payload = await response.json(); if (!response.ok) throw new Error(payload.error || '图文分析失败'); output = payload
      }
      const run = await library.createAnalysisRun({ category, productSnapshot: analysisProducts, analyses: output.analyses, candidateIds: output.candidates.map((candidate) => candidate.id), summary: `使用 ${analysisProducts.length} 个有效商品追加分析` })
      output = { ...output, analysisRunId: run.id, candidates: output.candidates.map((candidate) => ({ ...candidate, analysisRunId: run.id })) }
      setResult(output); setSavedIds([]); setNotice(`本次使用 ${analysisProducts.length} 个商品完成分析，新提示词将追加到现有资产。`)
    } catch (reason) { setError(reason instanceof Error ? reason.message : '分析失败') } finally { setBusy('') }
  }
  const saveCandidate = async (candidate: PromptAsset) => {
    setBusy(`save-${candidate.id}`); setError('')
    try { await library.createAsset(candidate); setSavedIds((current) => [...current, candidate.id]); setNotice(`“${candidate.name}”已作为草稿追加到资产库。`) } catch (reason) { setError(reason instanceof Error ? reason.message : '保存失败') } finally { setBusy('') }
  }
  const saveAll = async () => { if (result) for (const candidate of result.candidates) if (!savedIds.includes(candidate.id)) await saveCandidate(candidate) }
  const copy = async (id: string, text: string) => { await navigator.clipboard.writeText(text); setCopiedId(id); window.setTimeout(() => setCopiedId(''), 1500) }

  return (
    <div className="space-y-5">
      <div><h1 className="text-xl font-semibold text-slate-900">类目数据源与追加分析</h1><p className="mt-1 text-xs text-slate-500">先确认要分析的商品，再逐商品分析并追加主图、详情图提示词</p></div>
      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">{error}</div>}
      {notice && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700">{notice}</div>}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-5 py-4"><h2 className="text-sm font-semibold text-slate-800">1. 采集候选商品</h2><p className="mt-1 text-[11px] text-slate-400">采集结果不会自动进入数据源，需由你勾选确认</p></div>
        <div className="p-5"><div className="flex gap-2"><div className="relative flex-1"><Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={category} onChange={(event) => { setCategory(event.target.value); setResult(null) }} placeholder="输入商品类目或商品名" className="input-admin h-10 pl-10" /></div><select value={collectLimit} onChange={(event) => setCollectLimit(Number(event.target.value))} className="input-admin w-28"><option value={5}>采集 5 个</option><option value={10}>采集 10 个</option><option value={20}>采集 20 个</option><option value={30}>采集 30 个</option></select><button type="button" disabled={busy === 'collect'} onClick={() => void collect()} className="flex h-10 items-center gap-2 rounded-xl bg-blue-600 px-4 text-xs font-medium text-white">{busy === 'collect' ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}采集候选商品</button></div>
          <div className="mt-3 flex items-center justify-between"><button type="button" onClick={() => setManualOpen(!manualOpen)} className="flex items-center gap-1 text-[11px] text-slate-500">{manualOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}通过链接或图片导入</button><button type="button" onClick={loadDemo} className="text-[11px] font-medium text-blue-600">载入示例</button></div>
          {manualOpen && <div className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4"><div className="grid grid-cols-2 gap-3"><input value={manual.title} onChange={(event) => setManual({ ...manual, title: event.target.value })} placeholder="商品标题" className="input-admin" /><div className="relative"><Link2 className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" /><input value={manual.url} onChange={(event) => setManual({ ...manual, url: event.target.value })} placeholder="商品链接（可选）" className="input-admin pl-8" /></div></div><textarea value={manual.productText} onChange={(event) => setManual({ ...manual, productText: event.target.value })} rows={3} placeholder="粘贴商品卖点、详情文案" className="input-admin resize-none" /><input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={(event) => void uploadImages(event.target.files)} /><div className="flex items-center justify-between"><button type="button" onClick={() => fileInput.current?.click()} className="flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-[11px]"><Upload className="h-3.5 w-3.5" />上传主图/详情图（{localImages.length}/9）</button><button type="button" disabled={busy === 'manual'} onClick={() => void addManual()} className="flex h-8 items-center gap-1 rounded-lg bg-slate-800 px-3 text-[11px] text-white"><Plus className="h-3.5 w-3.5" />导入数据源</button></div></div>}
        </div>
        {candidateProducts.length > 0 && <div className="border-t border-slate-100 px-5 py-4"><div className="mb-3 flex items-center justify-between"><p className="text-xs font-medium text-slate-700">待确认候选 <span className="ml-1 text-blue-600">{candidateProducts.filter((product) => product.selected).length}/{candidateProducts.length}</span></p><button type="button" disabled={busy === 'confirm'} onClick={() => void confirmCandidates()} className="flex h-8 items-center gap-1 rounded-lg bg-blue-600 px-3 text-[11px] text-white"><Check className="h-3.5 w-3.5" />确认加入数据源</button></div><ProductGrid products={candidateProducts} onToggle={toggleCandidate} /></div>}
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-5 py-4"><div className="flex items-center justify-between"><div><h2 className="text-sm font-semibold text-slate-800">2. 管理本次分析数据源</h2><p className="mt-1 text-[11px] text-slate-400">默认选中全部有效商品；取消勾选或移除后，本次不再分析</p></div><span className="rounded-lg bg-blue-50 px-2.5 py-1 text-[10px] text-blue-700">已选 {analysisProducts.length}/{sourceProducts.length}</span></div></div>
        {sourceProducts.length ? <><ProductGrid products={sourceProducts} excludedIds={excludedIds} onToggle={(id) => setExcludedIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])} onRemove={(id) => void removeSource(id)} /><div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/50 px-5 py-4"><p className="text-[11px] text-slate-500">将逐个分析所选商品，再分别聚合主图和详情图，已有提示词不会覆盖</p><button type="button" disabled={busy === 'analyse' || !analysisProducts.length} onClick={() => void analyse()} className="flex h-10 items-center gap-2 rounded-xl bg-blue-600 px-5 text-xs font-medium text-white disabled:opacity-50">{busy === 'analyse' ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}分析所选商品并追加提示词</button></div></> : <div className="flex h-36 flex-col items-center justify-center text-center"><FileImage className="h-6 w-6 text-slate-300" /><p className="mt-2 text-xs text-slate-500">当前类目还没有有效商品</p><p className="mt-1 text-[10px] text-slate-400">先采集候选商品并确认，或通过链接导入</p></div>}
      </section>

      {result && <>
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white"><div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><div><h2 className="text-sm font-semibold text-slate-800">3. 本次逐商品分析</h2><p className="mt-1 text-[10px] text-slate-400">分析批次 {result.analysisRunId?.slice(0, 8)} · 历史记录已保存</p></div><span className="rounded-lg bg-blue-50 px-2.5 py-1 text-[10px] text-blue-700">{result.analyses.length} 份分析</span></div><div className="grid gap-4 p-5 xl:grid-cols-2">{result.analyses.map((analysis, index) => <article key={analysis.productId} className="border border-slate-200 p-4"><div className="flex items-center justify-between"><p className="text-xs font-semibold text-slate-700">商品 {String(index + 1).padStart(2, '0')}</p><span className="text-[9px] text-slate-400">{analysis.audience}</span></div><p className="mt-2 text-[11px] leading-5 text-slate-600">{analysis.productSummary}</p><div className="mt-3 rounded-lg bg-slate-50 p-3"><p className="mb-1 text-[9px] font-medium text-slate-500">提示词草稿</p><p className="font-mono text-[10px] leading-5 text-slate-600">{analysis.extractedPrompt}</p></div></article>)}</div></section>
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white"><div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><div><h2 className="text-sm font-semibold text-slate-800">4. 追加到类目提示词</h2><p className="mt-1 text-[10px] text-slate-400">每种图片类型 3 条，新结果不会覆盖已有资产</p></div><div className="flex gap-2"><button type="button" onClick={() => void saveAll()} className="flex h-8 items-center gap-1.5 rounded-lg border border-blue-200 px-3 text-[11px] text-blue-600"><Save className="h-3.5 w-3.5" />全部追加</button><button type="button" onClick={onDone} className="flex h-8 items-center rounded-lg bg-slate-800 px-3 text-[11px] text-white">返回资产库</button></div></div><div className="border-b border-slate-100 bg-slate-50/50 px-5 py-3"><div className="flex gap-1 rounded-xl bg-slate-100 p-1 w-fit">{(['AI 主图', 'AI 详情图'] as AggregateScene[]).map((scene) => <button key={scene} type="button" onClick={() => setActiveScene(scene)} className={`rounded-lg px-4 py-2 text-[11px] font-medium ${activeScene === scene ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-500'}`}>{scene} · {result.candidates.filter((candidate) => candidate.scene === scene).length} 条</button>)}</div></div><div className="space-y-6 p-5">{grouped.map(([type, candidates]) => <div key={type}><div className="mb-3 flex items-center gap-2"><h3 className="text-xs font-semibold text-slate-800">{type}</h3><span className="rounded bg-slate-100 px-2 py-0.5 text-[9px] text-slate-500">{candidates.length} 条</span><div className="h-px flex-1 bg-slate-100" /><span className="flex items-center gap-1 text-[9px] text-slate-400"><Layers className="h-3 w-3" />按类型追加</span></div><div className="grid gap-3 2xl:grid-cols-3">{candidates.map((candidate) => <article key={candidate.id} className="flex flex-col border border-slate-200 p-4"><div className="flex items-start justify-between gap-3"><h4 className="text-xs font-semibold leading-5 text-slate-800">{candidate.name}</h4><button type="button" title="复制提示词" onClick={() => void copy(candidate.id, candidate.basePrompt)} className="text-slate-400 hover:text-blue-600">{copiedId === candidate.id ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}</button></div><p className="mt-2 text-[10px] leading-5 text-slate-500">{candidate.summary}</p><p className="mt-3 flex-1 rounded-lg bg-slate-50 p-3 font-mono text-[10px] leading-5 text-slate-600">{candidate.basePrompt}</p><button type="button" disabled={savedIds.includes(candidate.id) || busy === `save-${candidate.id}`} onClick={() => void saveCandidate(candidate)} className={`mt-3 flex h-8 items-center justify-center gap-1.5 rounded-lg text-[11px] font-medium ${savedIds.includes(candidate.id) ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-600 text-white'}`}>{savedIds.includes(candidate.id) ? <Check className="h-3.5 w-3.5" /> : <ImagePlus className="h-3.5 w-3.5" />}{savedIds.includes(candidate.id) ? '已追加' : '保存到资产库'}</button></article>)}</div></div>)}</div></section>
      </>}
    </div>
  )
}

function ProductGrid({ products, excludedIds = [], onToggle, onRemove }: { products: ProductDraft[]; excludedIds?: string[]; onToggle: (id: string) => void; onRemove?: (id: string) => void }) {
  return <div className="grid gap-3 p-5 md:grid-cols-2 2xl:grid-cols-5">{products.map((product, index) => {
    const selected = excludedIds.length ? !excludedIds.includes(product.id) : product.selected
    return <article key={product.id} className={`relative flex gap-3 border p-3 transition ${selected ? 'border-blue-300 bg-blue-50/30' : 'border-slate-200 bg-slate-50/50 opacity-60'}`}><div role="checkbox" aria-checked={selected} tabIndex={0} onClick={() => onToggle(product.id)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') onToggle(product.id) }} className="flex min-w-0 flex-1 cursor-pointer gap-3"><div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-white">{product.mainImage ? <img src={product.mainImage} alt={product.title} className="h-full w-full object-cover" /> : <FileImage className="m-3 h-8 w-8 text-slate-300" />}</div><div className="min-w-0"><p className="text-[9px] text-blue-500">商品 {String(index + 1).padStart(2, '0')}</p><h3 className="mt-1 line-clamp-2 text-[10px] font-medium leading-4 text-slate-700">{product.title}</h3><p className="mt-1 flex items-center gap-1 text-[9px] text-slate-400"><ShoppingBag className="h-3 w-3" />{product.sales ? `已售 ${product.sales.toLocaleString()}` : product.shop}</p></div></div>{onRemove && <button type="button" title="移除商品" onClick={() => onRemove(product.id)} className="absolute right-1.5 top-1.5 rounded p-1 text-slate-300 hover:bg-rose-50 hover:text-rose-500"><Trash2 className="h-3 w-3" /></button>}</article>
  })}</div>
}
