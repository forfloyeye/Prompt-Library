import { useMemo, useState } from 'react'
import { BookOpen, Check, CheckCircle2, ChevronDown, Copy, FileImage, Filter, Image, Plus, RotateCcw, Wrench } from 'lucide-react'
import { filterPromptAssets, getLibraryStats } from '@/lib/library'
import { PromptDrawer } from '@/sections/PromptDrawer'
import type { LibraryFilters } from '@/types/image'
import type { useLibrary } from '@/hooks/useLibrary'

type Library = ReturnType<typeof useLibrary>

export function LibraryHome({ library, search, onSearch, onNewAnalysis }: { library: Library; search: string; onSearch: (value: string) => void; onNewAnalysis: () => void }) {
  const [filters, setFilters] = useState<LibraryFilters>({ category: 'all', scene: 'all', imageType: 'all', tool: 'all', status: 'all' })
  const [selectedId, setSelectedId] = useState('')
  const [copied, setCopied] = useState('')
  const stats = getLibraryStats(library.assets, library.imageTypes)
  const filtered = useMemo(() => filterPromptAssets(library.assets, { ...filters, search }), [library.assets, filters, search])
  const selected = library.assets.find((asset) => asset.id === selectedId)
  const categories = [...new Set(library.assets.map((asset) => asset.category))]
  const tools = [...new Set(library.assets.flatMap((asset) => asset.modelVariants.map((variant) => variant.tool)))]
  const setFilter = (key: keyof LibraryFilters, value: string) => setFilters((current) => ({ ...current, [key]: value }))
  const reset = () => { setFilters({ category: 'all', scene: 'all', imageType: 'all', tool: 'all', status: 'all' }); onSearch('') }

  const copy = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text)
    setCopied(id)
    window.setTimeout(() => setCopied(''), 1500)
  }

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between">
        <div><h1 className="text-xl font-semibold tracking-tight text-slate-900">提示词资产库</h1><p className="mt-1 text-xs text-slate-500">统一管理不同业务场景、图片类型和生图工具的提示词资产</p></div>
        <button type="button" onClick={onNewAnalysis} className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600 hover:border-blue-300 hover:text-blue-600"><Plus className="h-4 w-4" />新增提示词</button>
      </div>

      <div className="grid grid-cols-4 gap-4">
        {[
          { label: '提示词总数', value: stats.total, icon: BookOpen, note: '全部资产' },
          { label: '已验证', value: stats.verified, icon: CheckCircle2, note: `${stats.total ? Math.round(stats.verified / stats.total * 100) : 0}% 验证率` },
          { label: '图片类型', value: stats.imageTypes, icon: FileImage, note: '覆盖业务场景' },
          { label: '生图工具', value: stats.tools, icon: Wrench, note: '模型适配版本' },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-slate-200 bg-white px-4 py-3.5">
            <div className="flex items-center justify-between"><p className="text-[11px] font-medium text-slate-500">{item.label}</p><item.icon className="h-4 w-4 text-slate-400" /></div>
            <div className="mt-2 flex items-baseline gap-2"><span className="text-2xl font-semibold text-slate-900">{item.value}</span><span className="text-[10px] text-slate-400">{item.note}</span></div>
          </div>
        ))}
      </div>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 p-4">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-slate-400" />
            <span className="mr-1 text-xs font-medium text-slate-600">筛选</span>
            <FilterSelect value={filters.category ?? 'all'} onChange={(value) => setFilter('category', value)} options={[['all', '全部类目'], ...categories.map((value) => [value, value])]} />
            <FilterSelect value={filters.scene ?? 'all'} onChange={(value) => setFilter('scene', value)} options={[['all', '全部场景'], ['AI 主图', 'AI 主图'], ['AI 详情图', 'AI 详情图'], ['整套商品图', '整套商品图']]} />
            <FilterSelect value={filters.imageType ?? 'all'} onChange={(value) => setFilter('imageType', value)} options={[['all', '全部图片类型'], ...[...new Set(library.imageTypes.map((type) => type.name))].map((value) => [value, value])]} />
            <FilterSelect value={filters.tool ?? 'all'} onChange={(value) => setFilter('tool', value)} options={[['all', '全部工具'], ...tools.map((value) => [value, value])]} />
            <FilterSelect value={filters.status ?? 'all'} onChange={(value) => setFilter('status', value)} options={[['all', '全部状态'], ['draft', '草稿'], ['verified', '已验证']]} />
            <button type="button" onClick={reset} className="ml-auto flex items-center gap-1 text-[11px] text-slate-400 hover:text-blue-600"><RotateCcw className="h-3.5 w-3.5" />重置</button>
          </div>
        </div>

        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <p className="text-xs text-slate-500">共 <span className="font-semibold text-slate-800">{filtered.length}</span> 条提示词资产</p>
          <p className="text-[10px] text-slate-400">点击行查看与编辑详情</p>
        </div>

        {library.loading ? <div className="flex h-56 items-center justify-center text-xs text-slate-400">正在读取本地资产库…</div> : filtered.length === 0 ? (
          <div className="flex h-64 flex-col items-center justify-center text-center"><Image className="h-8 w-8 text-slate-300" /><p className="mt-3 text-sm font-medium text-slate-600">没有符合条件的提示词</p><p className="mt-1 text-xs text-slate-400">调整筛选条件，或从图文分析创建新资产</p></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] border-collapse text-left">
              <thead><tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-medium tracking-wide text-slate-500"><th className="px-4 py-2.5">提示词名称</th><th className="px-3 py-2.5">商品类目</th><th className="px-3 py-2.5">场景 / 图片类型</th><th className="px-3 py-2.5">适配工具</th><th className="px-3 py-2.5">状态</th><th className="px-3 py-2.5">更新时间</th><th className="w-16 px-3 py-2.5">操作</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((asset) => (
                  <tr key={asset.id} onClick={() => setSelectedId(asset.id)} className="group cursor-pointer text-xs transition hover:bg-blue-50/40">
                    <td className="max-w-[260px] px-4 py-3"><div className="flex items-center gap-2"><span className="truncate font-medium text-slate-800">{asset.name}</span>{asset.isExample && <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[9px] text-slate-500">示例</span>}</div><p className="mt-1 truncate text-[10px] text-slate-400">{asset.summary}</p></td>
                    <td className="px-3 py-3 text-slate-600">{asset.category}</td>
                    <td className="px-3 py-3"><p className="text-slate-600">{asset.scene}</p><p className="mt-1 text-[10px] text-slate-400">{asset.imageType}</p></td>
                    <td className="px-3 py-3"><div className="flex flex-wrap gap-1">{asset.modelVariants.slice(0, 2).map((variant) => <span key={variant.id} className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[9px] text-slate-500">{variant.tool}</span>)}{asset.modelVariants.length > 2 && <span className="text-[9px] text-slate-400">+{asset.modelVariants.length - 2}</span>}</div></td>
                    <td className="px-3 py-3"><span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${asset.status === 'verified' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}><span className={`h-1.5 w-1.5 rounded-full ${asset.status === 'verified' ? 'bg-emerald-500' : 'bg-amber-500'}`} />{asset.status === 'verified' ? '已验证' : '草稿'}</span></td>
                    <td className="whitespace-nowrap px-3 py-3 text-[10px] text-slate-400">{new Date(asset.updatedAt).toLocaleDateString('zh-CN')}</td>
                    <td className="px-3 py-3"><button type="button" title="复制基础提示词" onClick={(event) => { event.stopPropagation(); void copy(asset.id, asset.basePrompt) }} className="rounded-md p-1.5 text-slate-400 hover:bg-blue-100 hover:text-blue-600">{copied === asset.id ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selected && <PromptDrawer key={`${selected.id}:${selected.updatedAt}`} asset={selected} onClose={() => setSelectedId('')} onUpdate={library.updateAsset} onDelete={library.deleteAsset} />}
    </div>
  )
}

function FilterSelect({ value, onChange, options }: { value: string; onChange: (value: string) => void; options: string[][] }) {
  return <div className="relative"><select value={value} onChange={(event) => onChange(event.target.value)} className="h-8 appearance-none rounded-lg border border-slate-200 bg-white pl-2.5 pr-7 text-[11px] text-slate-600 outline-none hover:border-slate-300 focus:border-blue-400">{options.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" /></div>
}
