import { useMemo, useRef, useState } from 'react'
import { Check, CheckCircle2, ChevronDown, ChevronUp, Copy, FileImage, ImagePlus, Link2, LoaderCircle, Plus, Save, Search, ShoppingBag, Sparkles, Upload } from 'lucide-react'
import { createDemoAnalysisResult, demoProducts } from '@/data/imageDemo'
import type { BusinessScene, ImageAnalysisResult, ProductReference, PromptAsset } from '@/types/image'
import type { useLibrary } from '@/hooks/useLibrary'

type Library = ReturnType<typeof useLibrary>
type LocalImage = { fileUrl: string; publicUrl: string }
type ProductDraft = ProductReference & { localImages?: LocalImage[] }
const toolOptions = ['通用', '即梦', 'Midjourney', '通义万相']

export function ImageAnalysis({ library, onDone }: { library: Library; onDone: () => void }) {
  const [category, setCategory] = useState('')
  const [products, setProducts] = useState<ProductDraft[]>([])
  const [result, setResult] = useState<ImageAnalysisResult | null>(null)
  const [scene, setScene] = useState<BusinessScene>('AI 主图')
  const [selectedTypes, setSelectedTypes] = useState(['品牌首图', '商品细节图'])
  const [tools, setTools] = useState(['通用', '即梦'])
  const [manualOpen, setManualOpen] = useState(false)
  const [manual, setManual] = useState({ title: '', url: '', productText: '' })
  const [localImages, setLocalImages] = useState<LocalImage[]>([])
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [savedIds, setSavedIds] = useState<string[]>([])
  const [copiedId, setCopiedId] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)

  const selectedProducts = useMemo(() => products.filter((product) => product.selected), [products])
  const availableTypes = useMemo(() => library.imageTypes.filter((type) => type.scene === scene), [library.imageTypes, scene])

  const loadDemo = () => {
    setCategory('保温杯'); setProducts(demoProducts); setResult(null); setError(''); setNotice('已载入淘宝商品图文示例，分析结果仅用于流程演示。')
  }
  const collect = async () => {
    if (!category.trim()) return setError('先输入商品类目，例如“保温杯”。')
    setBusy('collect'); setError(''); setNotice('')
    try {
      const response = await fetch('/api/taobao/collect', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ category, limit: 20 }) })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || '淘宝采集失败')
      setProducts(payload.products); setResult(null); setNotice(`已获取 ${payload.products.length} 个商品，默认选择前 3 个。`)
    } catch (reason) { setError(reason instanceof Error ? reason.message : '采集失败') } finally { setBusy('') }
  }
  const toggleProduct = (id: string) => {
    const target = products.find((product) => product.id === id)
    if (target && !target.selected && selectedProducts.length >= 3) return setNotice('每次最多分析 3 个商品。')
    setProducts((current) => current.map((product) => product.id === id ? { ...product, selected: !product.selected } : product))
    setResult(null)
  }
  const uploadImages = async (files: FileList | null) => {
    if (!files?.length) return
    if (files.length + localImages.length > 9) return setError('每个商品最多上传 9 张图片。')
    const body = new FormData()
    Array.from(files).forEach((file) => body.append('images', file))
    setBusy('upload'); setError('')
    try {
      const response = await fetch('/api/images/upload', { method: 'POST', body })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || '图片上传失败')
      setLocalImages((current) => [...current, ...payload.images])
      setNotice(`已上传 ${payload.images.length} 张商品图片。`)
    } catch (reason) { setError(reason instanceof Error ? reason.message : '上传失败') } finally { setBusy(''); if (fileInput.current) fileInput.current.value = '' }
  }
  const addManual = () => {
    if (!manual.title.trim() && !manual.productText.trim()) return setError('请至少填写商品标题或商品文案。')
    const id = crypto.randomUUID()
    const product: ProductDraft = {
      id, title: manual.title.trim() || `${category || '商品'}参考商品`, url: manual.url.trim(), shop: '手动添加',
      mainImage: localImages[0]?.publicUrl ?? '', detailImages: localImages.slice(1).map((image) => image.publicUrl),
      productText: manual.productText.trim(), source: 'manual', selected: selectedProducts.length < 3, localImages,
    }
    setProducts((current) => [product, ...current]); setManual({ title: '', url: '', productText: '' }); setLocalImages([]); setResult(null); setNotice('商品已添加，可开始图文分析。'); setError('')
  }
  const toggleType = (name: string) => {
    if (!selectedTypes.includes(name) && selectedTypes.length >= 3) return setNotice('每次最多选择 3 种图片类型。')
    setSelectedTypes((current) => current.includes(name) ? current.filter((item) => item !== name) : [...current, name]); setResult(null)
  }
  const toggleTool = (tool: string) => { setTools((current) => current.includes(tool) ? current.filter((item) => item !== tool) : [...current, tool]); setResult(null) }

  const analyse = async () => {
    if (!selectedProducts.length) return setError('请至少选择 1 个参考商品。')
    if (!selectedTypes.length) return setError('请至少选择 1 种图片类型。')
    if (!tools.length) return setError('请至少选择 1 个生图工具。')
    setBusy('analyse'); setError(''); setNotice('')
    try {
      let output: ImageAnalysisResult
      if (selectedProducts.every((product) => product.source === 'example')) {
        await new Promise((resolve) => window.setTimeout(resolve, 900))
        output = createDemoAnalysisResult(scene, selectedTypes, tools)
      } else {
        const response = await fetch('/api/image-analysis', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            category, scene, imageTypes: selectedTypes, tools,
            products: selectedProducts.map((product) => ({
              id: product.id, title: product.title, url: product.url, sales: product.sales, productText: product.productText,
              images: product.localImages?.length ? product.localImages : [
                ...(product.mainImage ? [{ url: product.mainImage, publicUrl: product.mainImage }] : []),
                ...product.detailImages.map((url) => ({ url, publicUrl: url })),
              ],
            })),
          }),
        })
        const payload = await response.json()
        if (!response.ok) throw new Error(payload.error || '图文分析失败')
        output = payload
      }
      setResult(output); setSavedIds([]); setNotice('图文分析完成，每种图片类型已生成 2 套候选，请选择后入库。')
    } catch (reason) { setError(reason instanceof Error ? reason.message : '分析失败') } finally { setBusy('') }
  }
  const saveCandidate = async (candidate: PromptAsset) => {
    setBusy(`save-${candidate.id}`); setError('')
    try { await library.createAsset(candidate); setSavedIds((current) => [...current, candidate.id]); setNotice(`“${candidate.name}”已作为草稿入库。`) } catch (reason) { setError(reason instanceof Error ? reason.message : '保存失败') } finally { setBusy('') }
  }
  const saveAll = async () => {
    if (!result) return
    for (const candidate of result.candidates) if (!savedIds.includes(candidate.id)) await saveCandidate(candidate)
  }
  const copy = async (id: string, text: string) => { await navigator.clipboard.writeText(text); setCopiedId(id); window.setTimeout(() => setCopiedId(''), 1500) }

  return (
    <div className="space-y-5">
      <div><h1 className="text-xl font-semibold text-slate-900">商品图文分析</h1><p className="mt-1 text-xs text-slate-500">从淘宝参考商品提炼视觉方法，生成可入库的图片提示词</p></div>
      {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">{error}</div>}
      {notice && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700">{notice}</div>}

      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-5 py-4"><h2 className="text-sm font-semibold text-slate-800">1. 选择参考商品</h2><p className="mt-1 text-[11px] text-slate-400">按销量寻找参考，销量只用于筛选，不直接代表图片质量</p></div>
        <div className="p-5">
          <div className="flex gap-2"><div className="relative flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={category} onChange={(event) => setCategory(event.target.value)} placeholder="输入商品类目，例如：保温杯" className="input-admin h-10 pl-9" /></div><button type="button" disabled={busy === 'collect'} onClick={() => void collect()} className="flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-xs font-medium text-white hover:bg-blue-700">{busy === 'collect' ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}采集淘宝商品</button></div>
          <div className="mt-3 flex items-center justify-between"><button type="button" onClick={() => setManualOpen(!manualOpen)} className="flex items-center gap-1 text-[11px] text-slate-500 hover:text-blue-600">{manualOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}手动添加商品与图片</button><button type="button" onClick={loadDemo} className="text-[11px] font-medium text-blue-600">载入示例</button></div>
          {manualOpen && <div className="mt-4 space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div className="grid grid-cols-2 gap-3"><input value={manual.title} onChange={(event) => setManual({ ...manual, title: event.target.value })} placeholder="商品标题" className="input-admin" /><div className="relative"><Link2 className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" /><input value={manual.url} onChange={(event) => setManual({ ...manual, url: event.target.value })} placeholder="商品链接（可选）" className="input-admin pl-8" /></div></div>
            <textarea value={manual.productText} onChange={(event) => setManual({ ...manual, productText: event.target.value })} rows={3} placeholder="粘贴商品卖点、详情文案等" className="input-admin resize-none" />
            <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={(event) => void uploadImages(event.target.files)} />
            <div className="flex items-center justify-between"><div className="flex items-center gap-2"><button type="button" disabled={busy === 'upload'} onClick={() => fileInput.current?.click()} className="flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-[11px] text-slate-600"><Upload className="h-3.5 w-3.5" />{busy === 'upload' ? '上传中' : '上传主图/详情图'}</button><span className="text-[10px] text-slate-400">已选 {localImages.length}/9 张</span></div><button type="button" onClick={addManual} className="flex h-8 items-center gap-1 rounded-lg bg-slate-800 px-3 text-[11px] text-white"><Plus className="h-3.5 w-3.5" />添加商品</button></div>
          </div>}
        </div>
        {products.length > 0 && <div className="border-t border-slate-100">
          <div className="flex items-center justify-between px-5 py-3"><p className="text-xs font-medium text-slate-600">参考商品 <span className="ml-2 text-blue-600">已选 {selectedProducts.length}/3</span></p><p className="text-[10px] text-slate-400">点击选择</p></div>
          <div className="grid gap-3 px-5 pb-5 lg:grid-cols-3">{products.map((product) => <div key={product.id} role="checkbox" aria-checked={product.selected} tabIndex={0} onClick={() => toggleProduct(product.id)} className={`flex cursor-pointer gap-3 rounded-lg border p-3 transition ${product.selected ? 'border-blue-400 bg-blue-50/40' : 'border-slate-200 hover:border-slate-300'}`}>
            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-100">{product.mainImage ? <img src={product.mainImage} alt={product.title} className="h-full w-full object-cover" /> : <FileImage className="m-4 h-8 w-8 text-slate-300" />}</div>
            <div className="min-w-0 flex-1"><div className="flex items-start gap-1"><h3 className="line-clamp-2 flex-1 text-[11px] font-medium leading-4 text-slate-700">{product.title}</h3>{product.selected && <CheckCircle2 className="h-4 w-4 shrink-0 text-blue-600" />}</div><p className="mt-1 truncate text-[10px] text-slate-400">{product.shop}</p><div className="mt-1.5 flex items-center gap-2 text-[10px] text-slate-500">{product.sales && <span className="flex items-center gap-1"><ShoppingBag className="h-3 w-3" />已售 {product.sales.toLocaleString()}</span>}{product.source === 'example' && <span className="rounded bg-amber-50 px-1 text-amber-600">示例</span>}</div></div>
          </div>)}</div>
        </div>}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-slate-800">2. 配置生成方向</h2>
        <div className="mt-4 grid gap-5 lg:grid-cols-[180px_1fr_260px]">
          <div><label className="text-[11px] font-medium text-slate-500">业务场景</label><select value={scene} onChange={(event) => { setScene(event.target.value as BusinessScene); setSelectedTypes([]); setResult(null) }} className="input-admin mt-2"><option>AI 主图</option><option>AI 详情图</option><option>整套商品图</option></select></div>
          <div><label className="text-[11px] font-medium text-slate-500">图片类型（最多 3 种）</label><div className="mt-2 flex flex-wrap gap-2">{availableTypes.map((type) => <button key={type.id} type="button" onClick={() => toggleType(type.name)} className={`rounded-lg border px-2.5 py-1.5 text-[11px] ${selectedTypes.includes(type.name) ? 'border-blue-400 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-500'}`}>{type.name}</button>)}</div></div>
          <div><label className="text-[11px] font-medium text-slate-500">适配生图工具</label><div className="mt-2 flex flex-wrap gap-2">{toolOptions.map((tool) => <button key={tool} type="button" onClick={() => toggleTool(tool)} className={`rounded-lg border px-2.5 py-1.5 text-[11px] ${tools.includes(tool) ? 'border-blue-400 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-500'}`}>{tool}</button>)}</div></div>
        </div>
        <div className="mt-5 flex justify-end"><button type="button" disabled={busy === 'analyse'} onClick={() => void analyse()} className="flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50">{busy === 'analyse' ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}分析图文并生成候选</button></div>
      </section>

      {result && <>
        <section className="rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-100 px-5 py-4"><h2 className="text-sm font-semibold text-slate-800">3. 图文分析结论</h2></div>
          <div className="grid gap-4 p-5 lg:grid-cols-3">{result.analyses.map((analysis, index) => <article key={analysis.productId} className="rounded-lg border border-slate-200 p-4"><p className="text-xs font-semibold text-slate-700">参考商品 {index + 1}</p><p className="mt-3 text-[11px] leading-5 text-slate-600">{analysis.productSummary}</p><dl className="mt-3 space-y-2 text-[10px] leading-4"><div><dt className="font-medium text-slate-500">构图</dt><dd className="mt-0.5 text-slate-400">{analysis.composition}</dd></div><div><dt className="font-medium text-slate-500">光线</dt><dd className="mt-0.5 text-slate-400">{analysis.lighting}</dd></div><div><dt className="font-medium text-slate-500">可复用</dt><dd className="mt-0.5 text-slate-400">{analysis.reusableMethods}</dd></div></dl>{analysis.evidenceWarning && <p className="mt-3 rounded bg-amber-50 p-2 text-[10px] text-amber-700">{analysis.evidenceWarning}</p>}</article>)}</div>
        </section>
        <section className="rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><div><h2 className="text-sm font-semibold text-slate-800">4. 候选提示词</h2><p className="mt-1 text-[10px] text-slate-400">保存后统一为草稿，验证后再标记已验证</p></div><div className="flex gap-2"><button type="button" onClick={() => void saveAll()} className="flex h-8 items-center gap-1.5 rounded-lg border border-blue-200 px-3 text-[11px] font-medium text-blue-600"><Save className="h-3.5 w-3.5" />全部入库</button><button type="button" onClick={onDone} className="flex h-8 items-center rounded-lg bg-slate-800 px-3 text-[11px] text-white">返回资产库</button></div></div>
          <div className="grid gap-4 p-5 xl:grid-cols-2">{result.candidates.map((candidate) => <article key={candidate.id} className="rounded-lg border border-slate-200 p-4"><div className="flex items-start justify-between gap-3"><div><div className="flex items-center gap-2"><span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] text-blue-700">{candidate.imageType}</span><span className="text-[10px] text-slate-400">{candidate.scene}</span></div><h3 className="mt-2 text-sm font-semibold text-slate-800">{candidate.name}</h3></div><button type="button" onClick={() => void copy(candidate.id, candidate.basePrompt)} className="text-slate-400 hover:text-blue-600">{copiedId === candidate.id ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}</button></div><p className="mt-2 text-[11px] leading-5 text-slate-500">{candidate.summary}</p><div className="mt-3 rounded-lg bg-slate-50 p-3 font-mono text-[10px] leading-5 text-slate-600">{candidate.basePrompt}</div><div className="mt-3 flex items-center justify-between"><div className="flex gap-1">{candidate.modelVariants.map((variant) => <span key={variant.id} className="rounded border border-slate-200 px-1.5 py-0.5 text-[9px] text-slate-500">{variant.tool}</span>)}</div><button type="button" disabled={savedIds.includes(candidate.id) || busy === `save-${candidate.id}`} onClick={() => void saveCandidate(candidate)} className={`flex h-8 items-center gap-1.5 rounded-lg px-3 text-[11px] font-medium ${savedIds.includes(candidate.id) ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-600 text-white'}`}>{savedIds.includes(candidate.id) ? <Check className="h-3.5 w-3.5" /> : <ImagePlus className="h-3.5 w-3.5" />}{savedIds.includes(candidate.id) ? '已入库' : '保存到资产库'}</button></div></article>)}</div>
        </section>
      </>}
    </div>
  )
}
