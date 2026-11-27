import { useState } from 'react'
import { ArrowRight, Captions, Crosshair, Lightbulb, MessageSquareText, Play, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatTime } from '@/lib/workspace'
import type { WorkspaceResult } from '@/types'

export function AnalysisPanel({ result, category, onShowPrompts }: { result: WorkspaceResult; category: string; onShowPrompts: () => void }) {
  const [activeId, setActiveId] = useState(result.analyses[0]?.videoId ?? '')
  const analysis = result.analyses.find((item) => item.videoId === activeId) ?? result.analyses[0]

  if (!analysis) return null

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50 to-white px-6 py-5 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600"><Sparkles className="h-4 w-4" /> {result.isExample ? '示例拆解结果' : 'AI 拆解完成'}</div>
          <h2 className="mt-1.5 text-lg font-semibold text-slate-950">已拆解 {result.analyses.length} 条「{category || '商品'}」参考视频</h2>
          <p className="mt-1 text-sm text-slate-500">先看懂每条视频的拍法，再使用右侧生成的提示词。</p>
        </div>
        <Button onClick={onShowPrompts} className="h-10 shrink-0 rounded-xl bg-indigo-600 px-5 hover:bg-indigo-700">查看 3 套提示词 <ArrowRight /></Button>
      </div>

      <div className="grid gap-5 xl:grid-cols-[220px_1fr]">
        <aside className="h-fit rounded-2xl border border-slate-200/80 bg-white p-3">
          <p className="px-3 pb-2 pt-1 text-xs font-medium text-slate-400">参考视频</p>
          <div className="space-y-1">
            {result.analyses.map((item, index) => (
              <button
                key={item.videoId}
                type="button"
                onClick={() => setActiveId(item.videoId)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition ${item.videoId === analysis.videoId ? 'bg-indigo-50 text-indigo-800' : 'text-slate-600 hover:bg-slate-50'}`}
              >
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-semibold ${item.videoId === analysis.videoId ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'}`}>{index + 1}</span>
                <span className="min-w-0">
                  <span className="block truncate text-xs font-medium">参考视频 {index + 1}</span>
                  <span className="mt-0.5 block text-[11px] opacity-60">{item.shots.length} 个分镜</span>
                </span>
              </button>
            ))}
          </div>
        </aside>

        <div className="min-w-0 space-y-5">
          <section className="rounded-2xl border border-slate-200/80 bg-white p-6">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white"><Play className="ml-0.5 h-3.5 w-3.5 fill-current" /></span>
              <h3 className="font-semibold text-slate-900">整体创意拆解</h3>
            </div>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500"><Crosshair className="h-3.5 w-3.5" /> 商品与核心卖点</p>
                <p className="mt-2 text-sm leading-6 text-slate-700">{analysis.productSummary}</p>
              </div>
              <div className="rounded-xl bg-amber-50/70 p-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-700"><Lightbulb className="h-3.5 w-3.5" /> 开头钩子</p>
                <p className="mt-2 text-sm leading-6 text-slate-700">{analysis.hook}</p>
              </div>
            </div>
            <div className="mt-4 rounded-xl border border-slate-100 p-4">
              <p className="text-xs font-semibold text-slate-500">内容结构</p>
              <p className="mt-2 text-sm leading-6 text-slate-700">{analysis.overallSummary}</p>
            </div>
            <div className="mt-4 flex gap-3 rounded-xl bg-indigo-50/60 p-4">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
              <div><p className="text-xs font-semibold text-indigo-700">可复用拍法</p><p className="mt-1.5 text-sm leading-6 text-slate-700">{analysis.reusableMethod}</p></div>
            </div>
          </section>

          <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h3 className="font-semibold text-slate-900">逐镜头分镜</h3>
              <span className="text-xs text-slate-400">画面 · 口播 · 镜头作用</span>
            </div>
            <div className="divide-y divide-slate-100">
              {analysis.shots.map((shot, index) => (
                <article key={shot.id} className="grid gap-5 p-5 sm:grid-cols-[148px_1fr] sm:p-6">
                  <div>
                    <div className="aspect-video overflow-hidden rounded-xl bg-slate-100">
                      {shot.keyframe ? <img src={shot.keyframe} alt={`分镜 ${index + 1}`} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-slate-400"><Play /></div>}
                    </div>
                    <div className="mt-2.5 flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700">镜头 {String(index + 1).padStart(2, '0')}</span>
                      <span className="font-mono text-[10px] text-slate-400">{formatTime(shot.start)}—{formatTime(shot.end)}</span>
                    </div>
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-indigo-50 px-2 py-1 text-[11px] font-medium text-indigo-700">{shot.purpose}</span>
                      {shot.subtitles && <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-[11px] text-slate-600"><Captions className="h-3 w-3" />{shot.subtitles}</span>}
                    </div>
                    <p className="mt-3 text-sm leading-6 text-slate-700">{shot.visual}</p>
                    {shot.speech && <div className="mt-3 flex gap-2 rounded-lg bg-slate-50 px-3 py-2.5 text-xs leading-5 text-slate-600"><MessageSquareText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" /><span>{shot.speech}</span></div>}
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
