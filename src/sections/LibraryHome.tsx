import { useMemo, useState } from 'react'
import { BookOpen, Check, CheckCircle2, ChevronDown, ChevronRight, Copy, FileImage, History, Image, Layers, Package, RotateCcw, Video, X } from 'lucide-react'
import { filterPromptAssets } from '@/lib/library'
import { buildCategoryTree, filterAssetsByCategory, firstCategoryWithAssets } from '@/lib/category'
import { PromptDrawer } from '@/sections/PromptDrawer'
import { CategoryTree } from '@/sections/CategoryTree'
import { DataSourcePanel } from '@/sections/DataSourcePanel'
import { AnalysisHistory } from '@/sections/AnalysisHistory'
import { ImageAnalysis } from '@/sections/ImageAnalysis'
import type { CategoryNode, LibraryFilters, PromptAsset } from '@/types/image'
import type { useLibrary } from '@/hooks/useLibrary'

type Library = ReturnType<typeof useLibrary>
type ContentGroup = 'main' | 'detail' | 'video'
type CategoryView = 'assets' | 'sources' | 'history'

export function LibraryHome({ library, search, onSearch }: { library: Library; search: string; onSearch: (value: string) => void }) {
  const [selectedId, setSelectedId] = useState(() => localStorage.getItem('prompt-library.selected-category') ?? '')
  const [group, setGroup] = useState<ContentGroup>('main')
  const [view, setView] = useState<CategoryView>('assets')
  const [filters, setFilters] = useState<LibraryFilters>({ imageType: 'all', status: 'all' })
  const [selectedAssetId, setSelectedAssetId] = useState('')
  const [analysisOpen, setAnalysisOpen] = useState(false)
  const [copied, setCopied] = useState('')
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({})
  const nodes = useMemo(() => buildCategoryTree(library.assets, library.categories), [library.assets, library.categories])
  const selectedNode = useMemo(() => findNode(nodes, selectedId) ?? firstCategoryWithAssets(nodes) ?? firstLeaf(nodes), [nodes, selectedId])
  const selectedAssets = useMemo(() => filterAssetsByCategory(library.assets, selectedNode), [library.assets, selectedNode])
  const categoryProducts = library.products.filter((product) => selectedNode?.categoryKeys.includes(product.category))
  const categoryRuns = library.analysisRuns.filter((run) => selectedNode?.categoryKeys.includes(run.category))
  const baseAssets = search.trim() ? library.assets : selectedAssets
  const groupAssets = baseAssets.filter((asset) => group === 'main' ? asset.scene === 'AI 主图' : group === 'detail' ? asset.scene === 'AI 详情图' : false)
  const filtered = useMemo(() => filterPromptAssets(groupAssets, { ...filters, search }), [groupAssets, filters, search])
  const selectedAsset = library.assets.find((asset) => asset.id === selectedAssetId)
  const selectedTypes = library.imageTypes.filter((type) => type.scene !== '整套商品图')
  const selectCategory = (node: CategoryNode) => { setSelectedId(node.id); localStorage.setItem('prompt-library.selected-category', node.id); setOpenGroups({}) }
  const openAnalysis = () => { localStorage.setItem('prompt-library.analysis-category', selectedNode?.name ?? ''); setAnalysisOpen(true) }
  const copy = async (id: string, text: string) => { await navigator.clipboard.writeText(text); setCopied(id); window.setTimeout(() => setCopied(''), 1500) }
  const reset = () => { setFilters({ imageType: 'all', status: 'all' }); onSearch('') }
  const groups = useMemo(() => {
    const map = new Map<string, PromptAsset[]>()
    filtered.forEach((asset) => map.set(asset.imageType, [...(map.get(asset.imageType) ?? []), asset]))
    return [...map.entries()].sort(([a], [b]) => (selectedTypes.findIndex((type) => type.name === a) < 0 ? 999 : selectedTypes.findIndex((type) => type.name === a)) - (selectedTypes.findIndex((type) => type.name === b) < 0 ? 999 : selectedTypes.findIndex((type) => type.name === b)))
  }, [filtered, selectedTypes])
  const mainTypeCount = new Set(selectedAssets.filter((asset) => asset.scene === 'AI 主图').map((asset) => asset.imageType)).size
  const detailTypeCount = new Set(selectedAssets.filter((asset) => asset.scene === 'AI 详情图').map((asset) => asset.imageType)).size
  const titlePath = search.trim() ? `全部类目 / 搜索“${search}”` : selectedNode?.path ?? '未分组'
  const actionLabel = !categoryProducts.length ? '添加商品' : selectedAssets.length ? '追加提示词' : '生成提示词'

  return (
    <div>
      <div className="grid items-start gap-4 xl:grid-cols-[210px_1fr]">
        <CategoryTree nodes={nodes} selectedId={selectedNode?.id ?? ''} onSelect={selectCategory} onAdd={library.addCategory} />
        <div className="min-w-0 space-y-3">
          <section className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3">
            <div className="flex items-center justify-between gap-4"><div className="min-w-0"><div className="flex items-center gap-1 text-[9px] text-slate-400">{titlePath.split('/').map((item, index, array) => <span key={`${item}-${index}`} className="flex items-center gap-1"><span className={index === array.length - 1 ? 'font-medium text-slate-500' : ''}>{item.trim()}</span>{index < array.length - 1 && <ChevronRight className="h-3 w-3" />}</span>)}</div><div className="mt-1 flex items-baseline gap-2"><h2 className="text-base font-semibold text-slate-900">{search.trim() ? '跨类目搜索' : selectedNode?.name ?? '空类目'}</h2><span className="text-[10px] text-slate-400">{selectedAssets.length} 条资产 · 更新 {latestDate(selectedAssets)}</span></div></div><button type="button" onClick={openAnalysis} className="flex h-8 shrink-0 items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-3 text-[11px] font-medium text-blue-700"><RotateCcw className="h-3.5 w-3.5" />{actionLabel}</button></div>
            <div className="mt-2 flex items-center gap-4 border-t border-slate-100 pt-2 text-[10px] text-slate-500">{[
              { label: '提示词', value: selectedAssets.length, icon: BookOpen }, { label: '已验证', value: selectedAssets.filter((asset) => asset.status === 'verified').length, icon: CheckCircle2 }, { label: '主图类型', value: mainTypeCount, icon: Image }, { label: '详情类型', value: detailTypeCount, icon: Layers },
            ].map(({ label, value, icon: Icon }) => <span key={label} className="flex items-center gap-1.5"><Icon className="h-3 w-3 text-blue-500" />{label}<strong className="font-semibold text-slate-700">{value}</strong></span>)}</div>
          </section>

          <div className="flex w-fit items-center gap-1 rounded-xl border border-slate-200/80 bg-white p-1 shadow-sm">{([
            ['assets', '提示词资产', BookOpen], ['sources', '商品管理', Package], ['history', '分析记录', History],
          ] as const).map(([id, label, Icon]) => <button key={id} type="button" onClick={() => setView(id)} className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-[11px] font-medium ${view === id ? 'bg-blue-50 text-blue-700' : 'text-slate-500 hover:bg-slate-50'}`}><Icon className="h-3.5 w-3.5" />{label}{id === 'sources' && <span className="text-[9px] text-slate-400">{categoryProducts.length}</span>}{id === 'history' && <span className="text-[9px] text-slate-400">{categoryRuns.length}</span>}</button>)}</div>

          {view === 'assets' && <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3"><div className="flex gap-1 rounded-xl bg-slate-100 p-1">{([
              ['main', '主图提示词', Image], ['detail', '详情图提示词', FileImage], ['video', '视频提示词', Video],
            ] as const).map(([id, label, Icon]) => <button key={id} type="button" onClick={() => setGroup(id)} className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-[11px] font-medium transition ${group === id ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}><Icon className="h-3.5 w-3.5" />{label}</button>)}</div><div className="flex items-center gap-2"><select value={filters.imageType} onChange={(event) => setFilters({ ...filters, imageType: event.target.value })} className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-[10px] text-slate-500"><option value="all">全部图片类型</option>{[...new Set(groupAssets.map((asset) => asset.imageType))].map((type) => <option key={type}>{type}</option>)}</select><select value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })} className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-[10px] text-slate-500"><option value="all">全部状态</option><option value="draft">草稿</option><option value="verified">已验证</option></select><button type="button" onClick={reset} className="text-[10px] text-slate-400 hover:text-blue-600">重置</button></div></div>
            {library.loading ? <div className="flex h-56 items-center justify-center text-xs text-slate-400">正在读取本地资产库…</div> : group === 'video' ? <Empty icon={Video} title="视频提示词分组已就绪" description="后续视频资产也会按当前类目和视频类型归组，不与主图、详情图混在一起。" /> : groups.length === 0 ? <Empty icon={FileImage} title="当前范围还没有提示词" description="选择其他类目，或通过图文分析生成这个类目的提示词。" /> : <div className="divide-y divide-slate-100">{groups.map(([type, assets], index) => {
              const key = `${type}-${assets.map((asset) => asset.category).join(',')}`
              const open = openGroups[key] ?? index === 0
              return <div key={key}>
                <button type="button" aria-expanded={open} onClick={() => setOpenGroups({ ...openGroups, [key]: !open })} className="flex w-full items-center gap-3 bg-slate-50/40 px-5 py-3 text-left transition hover:bg-blue-50/40">
                  {open ? <ChevronDown className="h-4 w-4 text-slate-400" /> : <ChevronRight className="h-4 w-4 text-slate-400" />}<span className="text-xs font-semibold text-slate-700">{type}</span><span className="rounded-md bg-white px-2 py-0.5 text-[9px] text-slate-400 shadow-sm">{assets.length} 条</span><span className="text-[9px] text-emerald-600">{assets.filter((asset) => asset.status === 'verified').length} 条已验证</span>{search && <span className="text-[9px] text-slate-400">{[...new Set(assets.map((asset) => asset.category))].join(' / ')}</span>}<span className="ml-auto text-[9px] text-slate-400">{open ? '收起' : '展开'}</span>
                </button>
                {open && <div className="divide-y divide-slate-100">{assets.map((asset) => <div key={asset.id} role="button" tabIndex={0} onClick={() => setSelectedAssetId(asset.id)} onKeyDown={(event) => { if (event.key === 'Enter') setSelectedAssetId(asset.id) }} className="grid cursor-pointer grid-cols-[minmax(200px,1fr)_70px_80px_28px] items-center gap-3 px-5 py-2.5 pl-12 transition hover:bg-blue-50/30">
                  <div className="min-w-0"><div className="flex items-center gap-2"><p className="truncate text-xs font-medium text-slate-700">{asset.name}</p>{asset.isExample && <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[8px] text-slate-400">示例</span>}</div><p className="mt-1 truncate text-[10px] text-slate-400">{asset.summary}</p></div>
                  <span className={`w-fit rounded-full px-2 py-0.5 text-[9px] ${asset.status === 'verified' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>{asset.status === 'verified' ? '已验证' : '草稿'}</span><span className="text-[9px] text-slate-400">{new Date(asset.updatedAt).toLocaleDateString('zh-CN')}</span><button type="button" title="复制提示词" onClick={(event) => { event.stopPropagation(); void copy(asset.id, asset.basePrompt) }} className="rounded-lg p-1.5 text-slate-400 hover:bg-blue-100 hover:text-blue-600">{copied === asset.id ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}</button>
                </div>)}</div>}
              </div>
            })}</div>}
          </section>}
          {view === 'sources' && <DataSourcePanel category={selectedNode?.name ?? ''} products={categoryProducts} runs={categoryRuns} onAnalyse={openAnalysis} onImportLink={(url) => library.importProductLink(selectedNode?.name ?? '', url, 'taobao')} onRemove={library.removeProduct} />}
          {view === 'history' && <AnalysisHistory runs={categoryRuns} />}
        </div>
      </div>
      {selectedAsset && <PromptDrawer key={`${selectedAsset.id}:${selectedAsset.updatedAt}`} asset={selectedAsset} onClose={() => setSelectedAssetId('')} onUpdate={library.updateAsset} onDelete={library.deleteAsset} />}
      {analysisOpen && <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/25 p-4 backdrop-blur-[3px]">
        <button type="button" aria-label="关闭类目分析" onClick={() => setAnalysisOpen(false)} className="absolute inset-0" />
        <div role="dialog" aria-label="类目商品分析" className="relative flex h-[92vh] w-[min(1240px,calc(100vw-48px))] flex-col overflow-hidden rounded-2xl border border-white/60 bg-[#f3f6fa] shadow-[0_28px_90px_rgba(15,23,42,.24)]">
          <div className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-white/90 px-5 py-3 backdrop-blur-xl"><div><p className="text-sm font-semibold text-slate-800">{selectedNode?.name} · 商品采集与追加分析</p><p className="mt-0.5 text-[10px] text-slate-400">当前类目内完成，不会跳转页面</p></div><button type="button" aria-label="关闭分析弹窗" onClick={() => setAnalysisOpen(false)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X className="h-4 w-4" /></button></div>
          <div className="flex-1 overflow-y-auto p-5"><ImageAnalysis key={selectedNode?.id} library={library} onDone={() => setAnalysisOpen(false)} /></div>
        </div>
      </div>}
    </div>
  )
}

function findNode(nodes: CategoryNode[], id: string): CategoryNode | null { for (const node of nodes) { if (node.id === id) return node; const found = findNode(node.children, id); if (found) return found } return null }
function firstLeaf(nodes: CategoryNode[]): CategoryNode | null { for (const node of nodes) { if (!node.children.length) return node; const found = firstLeaf(node.children); if (found) return found } return null }
function latestDate(assets: PromptAsset[]) { if (!assets.length) return '—'; return new Date(assets.map((asset) => asset.updatedAt).sort().at(-1)!).toLocaleDateString('zh-CN') }
function Empty({ icon: Icon, title, description }: { icon: typeof Image; title: string; description: string }) { return <div className="flex h-64 flex-col items-center justify-center px-6 text-center"><span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-400"><Icon className="h-5 w-5" /></span><p className="mt-3 text-sm font-medium text-slate-600">{title}</p><p className="mt-1 max-w-sm text-[11px] leading-5 text-slate-400">{description}</p></div> }
