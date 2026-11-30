import { useMemo, useState } from 'react'
import { BookOpen, Check, CheckCircle2, ChevronDown, ChevronRight, Copy, FileImage, Image, Layers, Plus, RotateCcw, Video } from 'lucide-react'
import { filterPromptAssets } from '@/lib/library'
import { buildCategoryTree, filterAssetsByCategory, firstCategoryWithAssets } from '@/lib/category'
import { PromptDrawer } from '@/sections/PromptDrawer'
import { CategoryTree } from '@/sections/CategoryTree'
import type { CategoryNode, LibraryFilters, PromptAsset } from '@/types/image'
import type { useLibrary } from '@/hooks/useLibrary'

type Library = ReturnType<typeof useLibrary>
type ContentGroup = 'main' | 'detail' | 'video'

export function LibraryHome({ library, search, onSearch, onNewAnalysis }: { library: Library; search: string; onSearch: (value: string) => void; onNewAnalysis: () => void }) {
  const [selectedId, setSelectedId] = useState(() => localStorage.getItem('prompt-library.selected-category') ?? '')
  const [group, setGroup] = useState<ContentGroup>('main')
  const [filters, setFilters] = useState<LibraryFilters>({ imageType: 'all', status: 'all' })
  const [selectedAssetId, setSelectedAssetId] = useState('')
  const [copied, setCopied] = useState('')
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({})

  const nodes = useMemo(() => buildCategoryTree(library.assets, library.categories), [library.assets, library.categories])
  const selectedNode = useMemo(() => findNode(nodes, selectedId) ?? firstCategoryWithAssets(nodes) ?? firstLeaf(nodes), [nodes, selectedId])
  const selectedAssets = useMemo(() => filterAssetsByCategory(library.assets, selectedNode), [library.assets, selectedNode])
  const baseAssets = search.trim() ? library.assets : selectedAssets
  const groupAssets = baseAssets.filter((asset) => group === 'main' ? asset.scene === 'AI 主图' : group === 'detail' ? asset.scene === 'AI 详情图' : false)
  const filtered = useMemo(() => filterPromptAssets(groupAssets, { ...filters, search }), [groupAssets, filters, search])
  const selectedAsset = library.assets.find((asset) => asset.id === selectedAssetId)
  const selectedTypes = library.imageTypes.filter((type) => type.scene !== '整套商品图')

  const selectCategory = (node: CategoryNode) => { setSelectedId(node.id); localStorage.setItem('prompt-library.selected-category', node.id); setOpenGroups({}) }
  const copy = async (id: string, text: string) => { await navigator.clipboard.writeText(text); setCopied(id); window.setTimeout(() => setCopied(''), 1500) }
  const reset = () => { setFilters({ imageType: 'all', status: 'all' }); onSearch('') }

  const groups = useMemo(() => {
    const map = new Map<string, PromptAsset[]>()
    filtered.forEach((asset) => map.set(asset.imageType, [...(map.get(asset.imageType) ?? []), asset]))
    return [...map.entries()].sort(([a], [b]) => {
      const aIndex = selectedTypes.findIndex((type) => type.name === a)
      const bIndex = selectedTypes.findIndex((type) => type.name === b)
      return (aIndex < 0 ? 999 : aIndex) - (bIndex < 0 ? 999 : bIndex)
    })
  }, [filtered, selectedTypes])

  const mainTypeCount = new Set(selectedAssets.filter((asset) => asset.scene === 'AI 主图').map((asset) => asset.imageType)).size
  const detailTypeCount = new Set(selectedAssets.filter((asset) => asset.scene === 'AI 详情图').map((asset) => asset.imageType)).size
  const titlePath = search.trim() ? `全部类目 / 搜索“${search}”` : selectedNode?.path ?? '未分组'

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between"><div><h1 className="text-xl font-semibold tracking-tight text-slate-900">提示词资产库</h1><p className="mt-1 text-xs text-slate-500">按类目组织主图、详情图与视频提示词，逐类积累和验证</p></div><button type="button" onClick={onNewAnalysis} className="flex h-9 items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 text-xs font-medium text-white shadow-sm shadow-blue-200 hover:bg-blue-700"><Plus className="h-4 w-4" />分析新类目</button></div>
      <div className="grid items-start gap-5 xl:grid-cols-[224px_1fr]">
        <CategoryTree nodes={nodes} selectedId={selectedNode?.id ?? ''} onSelect={selectCategory} onAdd={library.addCategory} />
        <div className="min-w-0 space-y-4">
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5">
            <div className="flex items-start justify-between gap-4"><div><div className="flex items-center gap-1 text-[10px] text-slate-400">{titlePath.split('/').map((item, index, array) => <span key={`${item}-${index}`} className="flex items-center gap-1"><span className={index === array.length - 1 ? 'font-medium text-slate-600' : ''}>{item.trim()}</span>{index < array.length - 1 && <ChevronRight className="h-3 w-3" />}</span>)}</div><h2 className="mt-2 text-lg font-semibold text-slate-900">{search.trim() ? '跨类目搜索结果' : selectedNode?.name ?? '空类目'}</h2><p className="mt-1 text-[10px] text-slate-400">当前范围 {selectedAssets.length} 条资产 · 最近更新 {latestDate(selectedAssets)}</p></div><button type="button" onClick={onNewAnalysis} className="flex h-8 items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-3 text-[11px] font-medium text-blue-700"><RotateCcw className="h-3.5 w-3.5" />重新分析该类目</button></div>
            <div className="mt-5 grid grid-cols-4 gap-3">{[
              { label: '提示词总数', value: selectedAssets.length, icon: BookOpen }, { label: '已验证', value: selectedAssets.filter((asset) => asset.status === 'verified').length, icon: CheckCircle2 }, { label: '主图类型', value: mainTypeCount, icon: Image }, { label: '详情图类型', value: detailTypeCount, icon: Layers },
            ].map(({ label, value, icon: Icon }) => <div key={label} className="rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-3"><div className="flex items-center gap-2 text-[10px] text-slate-500"><Icon className="h-3.5 w-3.5 text-blue-500" />{label}</div><p className="mt-1.5 text-xl font-semibold text-slate-900">{value}</p></div>)}</div>
          </section>

          <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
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
                {open && <div className="divide-y divide-slate-100">{assets.map((asset) => <div key={asset.id} role="button" tabIndex={0} onClick={() => setSelectedAssetId(asset.id)} onKeyDown={(event) => { if (event.key === 'Enter') setSelectedAssetId(asset.id) }} className="grid cursor-pointer grid-cols-[minmax(200px,1fr)_70px_80px_28px] items-center gap-3 px-5 py-3.5 pl-12 transition hover:bg-blue-50/30">
                  <div className="min-w-0"><div className="flex items-center gap-2"><p className="truncate text-xs font-medium text-slate-700">{asset.name}</p>{asset.isExample && <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[8px] text-slate-400">示例</span>}</div><p className="mt-1 truncate text-[10px] text-slate-400">{asset.summary}</p></div>
                  <span className={`w-fit rounded-full px-2 py-0.5 text-[9px] ${asset.status === 'verified' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>{asset.status === 'verified' ? '已验证' : '草稿'}</span><span className="text-[9px] text-slate-400">{new Date(asset.updatedAt).toLocaleDateString('zh-CN')}</span><button type="button" title="复制提示词" onClick={(event) => { event.stopPropagation(); void copy(asset.id, asset.basePrompt) }} className="rounded-lg p-1.5 text-slate-400 hover:bg-blue-100 hover:text-blue-600">{copied === asset.id ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}</button>
                </div>)}</div>}
              </div>
            })}</div>}
          </section>
        </div>
      </div>
      {selectedAsset && <PromptDrawer key={`${selectedAsset.id}:${selectedAsset.updatedAt}`} asset={selectedAsset} onClose={() => setSelectedAssetId('')} onUpdate={library.updateAsset} onDelete={library.deleteAsset} />}
    </div>
  )
}

function findNode(nodes: CategoryNode[], id: string): CategoryNode | null { for (const node of nodes) { if (node.id === id) return node; const found = findNode(node.children, id); if (found) return found } return null }
function firstLeaf(nodes: CategoryNode[]): CategoryNode | null { for (const node of nodes) { if (!node.children.length) return node; const found = firstLeaf(node.children); if (found) return found } return null }
function latestDate(assets: PromptAsset[]) { if (!assets.length) return '—'; return new Date(assets.map((asset) => asset.updatedAt).sort().at(-1)!).toLocaleDateString('zh-CN') }
function Empty({ icon: Icon, title, description }: { icon: typeof Image; title: string; description: string }) { return <div className="flex h-64 flex-col items-center justify-center px-6 text-center"><span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-400"><Icon className="h-5 w-5" /></span><p className="mt-3 text-sm font-medium text-slate-600">{title}</p><p className="mt-1 max-w-sm text-[11px] leading-5 text-slate-400">{description}</p></div> }
