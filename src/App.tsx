import { useState } from 'react'
import { BarChart3, BookOpen, ChevronRight, Database, Images, LibraryBig, Plus, Search, Settings, Shapes } from 'lucide-react'
import { useLibrary } from '@/hooks/useLibrary'
import { LibraryHome } from '@/sections/LibraryHome'
import { ImageAnalysis } from '@/sections/ImageAnalysis'
import { ImageTypes } from '@/sections/ImageTypes'
import { SettingsDialog } from '@/sections/SettingsDialog'

type Page = 'library' | 'analysis' | 'types'

const navigation = [
  { id: 'library' as const, label: '提示词库', icon: BookOpen },
  { id: 'analysis' as const, label: '图文分析', icon: Images },
  { id: 'types' as const, label: '场景与图片类型', icon: Shapes },
]

export default function App() {
  const library = useLibrary()
  const [page, setPage] = useState<Page>('library')
  const [search, setSearch] = useState('')
  const [settingsOpen, setSettingsOpen] = useState(false)

  const pageTitle = page === 'library' ? '提示词资产库' : page === 'analysis' ? '商品图文分析' : '场景与图片类型'

  return (
    <div className="flex min-h-screen bg-[#f3f6fa] text-slate-800">
      <aside className="fixed inset-y-0 left-0 z-30 flex w-[224px] flex-col border-r border-slate-200/70 bg-white/95 text-slate-600 shadow-[4px_0_24px_rgba(15,23,42,.025)] backdrop-blur-xl">
        <div className="flex h-[68px] items-center gap-3 border-b border-slate-100 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-200/60"><LibraryBig className="h-[17px] w-[17px]" /></div>
          <div><p className="text-sm font-semibold tracking-tight text-slate-900">Prompt Library</p><p className="mt-0.5 text-[10px] text-slate-400">电商图片资产管理系统</p></div>
        </div>
        <nav className="flex-1 px-3 py-5">
          <p className="mb-2.5 px-3 text-[10px] font-medium tracking-[.12em] text-slate-400">工作空间</p>
          <div className="space-y-1.5">
            {navigation.map((item) => (
              <button key={item.id} type="button" onClick={() => setPage(item.id)} className={`group relative flex h-10 w-full items-center gap-3 rounded-xl px-3 text-[13px] font-medium transition-all ${page === item.id ? 'bg-blue-50 text-blue-700 shadow-[inset_0_0_0_1px_rgba(59,130,246,.06)]' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'}`}>
                {page === item.id && <span className="absolute -left-3 h-5 w-[3px] rounded-r-full bg-blue-600" />}
                <item.icon className={`h-4 w-4 transition ${page === item.id ? 'text-blue-600' : 'text-slate-400 group-hover:text-slate-600'}`} />{item.label}<ChevronRight className={`ml-auto h-3.5 w-3.5 transition ${page === item.id ? 'translate-x-0 text-blue-400 opacity-100' : '-translate-x-1 opacity-0 group-hover:translate-x-0 group-hover:opacity-50'}`} />
              </button>
            ))}
          </div>
          <p className="mb-2.5 mt-8 px-3 text-[10px] font-medium tracking-[.12em] text-slate-400">系统</p>
          <button type="button" onClick={() => setSettingsOpen(true)} className="flex h-10 w-full items-center gap-3 rounded-xl px-3 text-[13px] font-medium text-slate-500 transition hover:bg-slate-50 hover:text-slate-800"><Settings className="h-4 w-4 text-slate-400" />模型设置</button>
        </nav>
        <div className="border-t border-slate-100 p-4">
          <div className="rounded-xl border border-slate-100 bg-gradient-to-br from-slate-50 to-blue-50/40 p-3.5">
            <p className="flex items-center gap-2 text-[11px] font-medium text-slate-600"><span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white shadow-sm"><Database className="h-3.5 w-3.5 text-emerald-500" /></span>本地资产库</p>
            <p className="mt-2 text-[10px] leading-4 text-slate-400">数据保存在当前设备<br />不上传代码仓库</p>
          </div>
        </div>
      </aside>

      <div className="ml-[224px] min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between border-b border-slate-200/70 bg-white/80 px-7 backdrop-blur-xl">
          <div className="flex items-center gap-2 text-xs text-slate-400"><span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-50"><BarChart3 className="h-3.5 w-3.5 text-slate-500" /></span><span>资产管理</span><ChevronRight className="h-3.5 w-3.5 text-slate-300" /><span className="font-medium text-slate-700">{pageTitle}</span></div>
          <div className="flex items-center gap-3">
            <div className="relative w-72"><Search className="absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => { setSearch(event.target.value); if (page !== 'library') setPage('library') }} placeholder="搜索提示词、类目或场景" className="h-10 w-full rounded-xl border border-slate-200/80 bg-slate-50/80 pl-10 pr-3 text-xs outline-none transition placeholder:text-slate-400 focus:border-blue-300 focus:bg-white focus:ring-4 focus:ring-blue-100/60" /></div>
            <button type="button" onClick={() => setPage('analysis')} className="flex h-10 items-center gap-1.5 rounded-xl bg-blue-600 px-4 text-xs font-medium text-white shadow-sm shadow-blue-200 transition-all hover:-translate-y-px hover:bg-blue-700 hover:shadow-md hover:shadow-blue-200"><Plus className="h-4 w-4" />新建图文分析</button>
          </div>
        </header>

        <main className="p-5">
          {library.error && <div className="mb-4 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700 shadow-sm"><span>{library.error}</span><button type="button" onClick={() => void library.refresh()} className="font-medium">重新加载</button></div>}
          {page === 'library' && <LibraryHome library={library} search={search} onSearch={setSearch} onNewAnalysis={() => setPage('analysis')} />}
          {page === 'analysis' && <ImageAnalysis library={library} onDone={() => setPage('library')} />}
          {page === 'types' && <ImageTypes library={library} />}
        </main>
      </div>
      <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} onSaved={() => undefined} />
    </div>
  )
}
