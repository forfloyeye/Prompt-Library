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
    <div className="flex min-h-screen bg-[#f4f6f8] text-slate-800">
      <aside className="fixed inset-y-0 left-0 z-30 flex w-[220px] flex-col bg-[#111827] text-slate-300">
        <div className="flex h-16 items-center gap-3 border-b border-white/10 px-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white"><LibraryBig className="h-4 w-4" /></div>
          <div><p className="text-sm font-semibold text-white">Prompt Library</p><p className="mt-0.5 text-[10px] text-slate-500">电商图片资产管理系统</p></div>
        </div>
        <nav className="flex-1 px-3 py-5">
          <p className="mb-2 px-3 text-[10px] font-medium tracking-wider text-slate-500">工作空间</p>
          <div className="space-y-1">
            {navigation.map((item) => (
              <button key={item.id} type="button" onClick={() => setPage(item.id)} className={`flex h-10 w-full items-center gap-3 rounded-lg px-3 text-[13px] font-medium transition ${page === item.id ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-white/5 hover:text-slate-100'}`}>
                <item.icon className="h-4 w-4" />{item.label}<ChevronRight className={`ml-auto h-3.5 w-3.5 ${page === item.id ? 'opacity-100' : 'opacity-0'}`} />
              </button>
            ))}
          </div>
          <p className="mb-2 mt-7 px-3 text-[10px] font-medium tracking-wider text-slate-500">系统</p>
          <button type="button" onClick={() => setSettingsOpen(true)} className="flex h-10 w-full items-center gap-3 rounded-lg px-3 text-[13px] font-medium text-slate-400 transition hover:bg-white/5 hover:text-slate-100"><Settings className="h-4 w-4" />模型设置</button>
        </nav>
        <div className="border-t border-white/10 p-4">
          <div className="rounded-lg bg-white/5 p-3">
            <p className="flex items-center gap-2 text-[11px] text-slate-300"><Database className="h-3.5 w-3.5 text-emerald-400" />本地资产库</p>
            <p className="mt-1.5 text-[10px] leading-4 text-slate-500">数据保存在当前设备<br />不上传代码仓库</p>
          </div>
        </div>
      </aside>

      <div className="ml-[220px] min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-6">
          <div className="flex items-center gap-2 text-xs text-slate-400"><BarChart3 className="h-4 w-4" /><span>资产管理</span><ChevronRight className="h-3.5 w-3.5" /><span className="font-medium text-slate-700">{pageTitle}</span></div>
          <div className="flex items-center gap-3">
            <div className="relative w-64"><Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => { setSearch(event.target.value); if (page !== 'library') setPage('library') }} placeholder="搜索提示词、类目或场景" className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs outline-none transition focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100" /></div>
            <button type="button" onClick={() => setPage('analysis')} className="flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-xs font-medium text-white transition hover:bg-blue-700"><Plus className="h-4 w-4" />新建图文分析</button>
          </div>
        </header>

        <main className="p-6">
          {library.error && <div className="mb-4 flex items-center justify-between rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700"><span>{library.error}</span><button type="button" onClick={() => void library.refresh()} className="font-medium">重新加载</button></div>}
          {page === 'library' && <LibraryHome library={library} search={search} onSearch={setSearch} onNewAnalysis={() => setPage('analysis')} />}
          {page === 'analysis' && <ImageAnalysis library={library} onDone={() => setPage('library')} />}
          {page === 'types' && <ImageTypes library={library} />}
        </main>
      </div>
      <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} onSaved={() => undefined} />
    </div>
  )
}
