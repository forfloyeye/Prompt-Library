import { useState } from 'react'
import { Check, ChevronDown, ChevronUp, Clipboard, Copy, Download, RefreshCw, ShieldCheck, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { promptSetToText } from '@/lib/workspace'
import type { PromptSet, WorkspaceResult } from '@/types'

const cardStyles = [
  { badge: 'bg-indigo-100 text-indigo-700', button: 'bg-indigo-600 hover:bg-indigo-700', line: 'bg-indigo-500' },
  { badge: 'bg-amber-100 text-amber-700', button: 'bg-slate-900 hover:bg-slate-800', line: 'bg-amber-500' },
  { badge: 'bg-emerald-100 text-emerald-700', button: 'bg-slate-900 hover:bg-slate-800', line: 'bg-emerald-500' },
]

async function copyText(text: string) {
  await navigator.clipboard.writeText(text)
}

export function PromptPanel({ result, onRegenerate, isAnalysing }: { result: WorkspaceResult; onRegenerate: () => void; isAnalysing: boolean }) {
  const [copied, setCopied] = useState('')
  const [expanded, setExpanded] = useState<string[]>(result.promptSets.map((item) => item.id))

  const copy = async (id: string, text: string) => {
    await copyText(text)
    setCopied(id)
    window.setTimeout(() => setCopied(''), 1800)
  }

  const download = () => {
    const content = result.promptSets.map(promptSetToText).join('\n\n---\n\n')
    const url = URL.createObjectURL(new Blob([content], { type: 'text/markdown;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `商品提示词-${new Date().toISOString().slice(0, 10)}.md`
    anchor.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-5">
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white px-6 py-5 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600"><Sparkles className="h-4 w-4" /> {result.isExample ? '示例生成结果' : 'AI 已生成完成'}</div>
          <h2 className="mt-1.5 text-lg font-semibold text-slate-950">3 套可直接测试的带货视频提示词</h2>
          <p className="mt-1 text-sm text-slate-500">每套包含完整提示词、5 个分镜、口播和商品一致性约束。</p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button variant="outline" onClick={download} className="rounded-xl border-slate-200"><Download /> 导出</Button>
          <Button variant="outline" disabled={isAnalysing} onClick={onRegenerate} className="rounded-xl border-slate-200"><RefreshCw className={isAnalysing ? 'animate-spin' : ''} /> 重新生成</Button>
        </div>
      </section>

      <div className="grid items-start gap-5 xl:grid-cols-3">
        {result.promptSets.map((promptSet, index) => (
          <PromptCard
            key={promptSet.id}
            promptSet={promptSet}
            style={cardStyles[index]}
            expanded={expanded.includes(promptSet.id)}
            copied={copied}
            onCopy={copy}
            onToggle={() => setExpanded((current) => current.includes(promptSet.id) ? current.filter((id) => id !== promptSet.id) : [...current, promptSet.id])}
          />
        ))}
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-amber-100 bg-amber-50/70 px-4 py-3 text-xs leading-5 text-amber-800">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
        <p>提示词是用于生成测试的创意草案，不代表实际销量承诺。生成时请提供清晰的商品参考图，并检查商品结构、Logo、字幕和功能描述是否准确。</p>
      </div>
    </div>
  )
}

function PromptCard({ promptSet, style, expanded, copied, onCopy, onToggle }: {
  promptSet: PromptSet
  style: typeof cardStyles[number]
  expanded: boolean
  copied: string
  onCopy: (id: string, text: string) => void
  onToggle: () => void
}) {
  return (
    <article className="relative min-w-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,.03)]">
      <div className={`h-1 w-full ${style.line}`} />
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className={`inline-flex rounded-md px-2 py-1 text-[11px] font-semibold ${style.badge}`}>方案 {promptSet.direction === 'adapt' ? 'A' : promptSet.direction === 'selling-point' ? 'B' : 'C'}</span>
            <h3 className="mt-3 text-lg font-semibold text-slate-950">{promptSet.name}</h3>
          </div>
          <button type="button" title="复制整套提示词" onClick={() => onCopy(promptSet.id, promptSetToText(promptSet))} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600">
            {copied === promptSet.id ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
          </button>
        </div>
        <p className="mt-2 min-h-10 text-sm leading-5 text-slate-500">{promptSet.summary}</p>

        <div className="mt-5 rounded-xl bg-slate-50 p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500">完整视频提示词</p>
            <button type="button" onClick={() => onCopy(`${promptSet.id}-full`, promptSet.fullPrompt)} className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-indigo-600">
              {copied === `${promptSet.id}-full` ? <Check className="h-3 w-3 text-emerald-600" /> : <Clipboard className="h-3 w-3" />} 复制
            </button>
          </div>
          <p className={`mt-2.5 whitespace-pre-wrap text-xs leading-5 text-slate-700 ${expanded ? '' : 'line-clamp-4'}`}>{promptSet.fullPrompt}</p>
        </div>

        <button type="button" onClick={onToggle} className="mt-5 flex w-full items-center justify-between rounded-lg py-1 text-xs font-semibold text-slate-700">
          <span>逐镜头提示词 <span className="ml-1 font-normal text-slate-400">{promptSet.shots.length} 个</span></span>
          {expanded ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
        </button>

        {expanded && <div className="mt-3 space-y-3">
          {promptSet.shots.map((shot) => (
            <div key={shot.index} className="group rounded-xl border border-slate-100 p-3.5 transition hover:border-slate-200">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-800">镜头 {shot.index} <span className="ml-1.5 font-mono text-[10px] font-normal text-slate-400">{shot.timing}</span></p>
                <button type="button" title="复制这个镜头" onClick={() => onCopy(`${promptSet.id}-shot-${shot.index}`, shot.prompt)} className="text-slate-300 opacity-0 transition hover:text-indigo-600 group-hover:opacity-100">
                  {copied === `${promptSet.id}-shot-${shot.index}` ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              </div>
              <p className="mt-2 text-xs leading-5 text-slate-600">{shot.visual}</p>
              <p className="mt-2 border-l-2 border-slate-200 pl-2.5 text-[11px] leading-5 text-slate-500">{shot.speech}</p>
              <p className="mt-2 line-clamp-3 text-[11px] leading-5 text-slate-400">{shot.prompt}</p>
            </div>
          ))}
        </div>}

        <div className="mt-4 rounded-xl bg-rose-50/50 p-3.5">
          <p className="text-[11px] font-semibold text-rose-700">负面约束</p>
          <p className="mt-1.5 line-clamp-3 text-[11px] leading-5 text-slate-500">{promptSet.negativePrompt}</p>
        </div>

        <Button onClick={() => onCopy(promptSet.id, promptSetToText(promptSet))} className={`mt-5 h-10 w-full rounded-xl text-white ${style.button}`}>
          {copied === promptSet.id ? <Check /> : <Copy />}
          {copied === promptSet.id ? '已复制整套提示词' : '复制整套提示词'}
        </Button>
      </div>
    </article>
  )
}
