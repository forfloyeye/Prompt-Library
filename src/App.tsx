import { useEffect, useState } from 'react'
import { AlertCircle, Check, CheckCircle2, ChevronRight, Database, FileVideo2, Layers3, Plus, Settings, Sparkles, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useWorkspace } from '@/hooks/useWorkspace'
import { AnalysisPanel } from '@/sections/AnalysisPanel'
import { CollectionPanel } from '@/sections/CollectionPanel'
import { PromptPanel } from '@/sections/PromptPanel'
import { SettingsDialog, type ClientConfig } from '@/sections/SettingsDialog'

type Step = 'collect' | 'analysis' | 'prompts'

const steps: Array<{ id: Step; number: number; title: string; subtitle: string; icon: typeof FileVideo2 }> = [
  { id: 'collect', number: 1, title: '采集视频', subtitle: '找到同赛道参考', icon: FileVideo2 },
  { id: 'analysis', number: 2, title: '拆解分镜', subtitle: '读懂画面与口播', icon: Layers3 },
  { id: 'prompts', number: 3, title: '生成提示词', subtitle: '获得 3 套方案', icon: Sparkles },
]

export default function App() {
  const workspace = useWorkspace()
  const [step, setStep] = useState<Step>(workspace.result ? 'prompts' : 'collect')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [config, setConfig] = useState<ClientConfig | null>(null)

  useEffect(() => {
    fetch('/api/config').then((response) => response.ok ? response.json() : null).then(setConfig).catch(() => setConfig(null))
  }, [])

  const analyse = async () => {
    const result = await workspace.analyse()
    if (result) setStep('prompts')
  }

  const reset = () => {
    if ((workspace.videos.length || workspace.result) && !window.confirm('确定新建任务吗？当前工作区会被清空，已上传的视频文件仍会保留在本机。')) return
    workspace.reset()
    setStep('collect')
  }

  return (
    <div className="min-h-screen bg-[#f6f7fb] text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-5 sm:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-200"><Layers3 className="h-[18px] w-[18px]" /></div>
            <div>
              <div className="flex items-center gap-2"><h1 className="text-[15px] font-bold tracking-tight">Prompt Library</h1><span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-semibold tracking-wide text-slate-500">INTERNAL</span></div>
              <p className="text-[10px] text-slate-400">电商创意提示词工作台</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="mr-2 hidden items-center gap-1.5 text-[11px] text-slate-400 sm:inline-flex"><Database className="h-3.5 w-3.5" /> 本地数据</span>
            <Button variant="ghost" size="sm" onClick={reset} className="rounded-lg text-slate-500"><Plus /> <span className="hidden sm:inline">新建任务</span></Button>
            <Button variant="outline" size="sm" onClick={() => setSettingsOpen(true)} className="rounded-lg border-slate-200 text-slate-600"><Settings /> <span className="hidden sm:inline">模型设置</span></Button>
          </div>
        </div>
      </header>

      <div className="border-b border-slate-200/60 bg-white">
        <div className="mx-auto flex max-w-[1440px] items-center justify-center px-5 py-4 sm:px-8">
          <div className="flex w-full max-w-2xl items-center">
            {steps.map((item, index) => {
              const enabled = item.id === 'collect' || !!workspace.result
              const active = step === item.id
              const completed = (item.id === 'collect' && !!workspace.result) || (item.id === 'analysis' && step === 'prompts')
              return (
                <div key={item.id} className="flex min-w-0 flex-1 items-center last:flex-none">
                  <button type="button" disabled={!enabled} onClick={() => setStep(item.id)} className="group flex items-center gap-3 text-left disabled:cursor-not-allowed">
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border text-xs font-semibold transition ${active ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm shadow-indigo-200' : completed ? 'border-emerald-200 bg-emerald-50 text-emerald-600' : 'border-slate-200 bg-white text-slate-400'}`}>
                      {completed ? <Check className="h-4 w-4" /> : <item.icon className="h-4 w-4" />}
                    </span>
                    <span className="hidden min-w-0 sm:block"><span className={`block text-xs font-semibold ${active ? 'text-slate-900' : 'text-slate-500'}`}>{item.title}</span><span className="mt-0.5 block whitespace-nowrap text-[10px] text-slate-400">{item.subtitle}</span></span>
                  </button>
                  {index < steps.length - 1 && <div className="mx-4 h-px min-w-5 flex-1 bg-slate-200 sm:mx-6"><div className={`h-full transition ${completed ? 'bg-emerald-300' : ''}`} /></div>}
                </div>
              )
            })}
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-[1440px] px-5 py-7 sm:px-8 sm:py-8">
        <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium text-indigo-600">AI CREATIVE WORKSPACE</p>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-950">{step === 'collect' ? '从爆款参考到可用提示词' : step === 'analysis' ? '读懂每一条参考视频' : '选择一套，开始生成验证'}</h2>
            <p className="mt-2 text-sm text-slate-500">{step === 'collect' ? '不做复杂配置，输入类目就能开始。' : step === 'analysis' ? '逐镜头查看画面、口播与创意结构。' : '完整复制或按镜头使用，商品一致性约束已一并生成。'}</p>
          </div>
          {step === 'collect' && <div className={`inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] ${config?.hasApiKey && config.visionModel ? 'border-emerald-100 bg-emerald-50 text-emerald-700' : 'border-slate-200 bg-white text-slate-500'}`}><span className={`h-1.5 w-1.5 rounded-full ${config?.hasApiKey && config.visionModel ? 'bg-emerald-500' : 'bg-amber-400'}`} />{config?.hasApiKey && config.visionModel ? 'AI 分析已就绪' : '可体验示例 · 配置模型后分析真实视频'}</div>}
        </div>

        {workspace.error && <div role="alert" className="mb-5 flex items-start gap-3 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /><p className="flex-1 leading-5">{workspace.error}</p><button type="button" onClick={() => workspace.setError('')}><X className="h-4 w-4" /></button></div>}
        {workspace.notice && <div role="status" className="mb-5 flex items-start gap-3 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /><p className="flex-1 leading-5">{workspace.notice}</p><button type="button" onClick={() => workspace.setNotice('')}><X className="h-4 w-4" /></button></div>}

        {step === 'collect' && <CollectionPanel workspace={workspace} onAnalyse={() => void analyse()} />}
        {step === 'analysis' && workspace.result && <AnalysisPanel result={workspace.result} category={workspace.category} onShowPrompts={() => setStep('prompts')} />}
        {step === 'prompts' && workspace.result && <PromptPanel result={workspace.result} isAnalysing={workspace.isAnalysing} onRegenerate={() => void analyse()} />}

        {step !== 'collect' && <button type="button" onClick={() => setStep(step === 'prompts' ? 'analysis' : 'collect')} className="mx-auto mt-7 flex items-center gap-1 text-xs font-medium text-slate-400 transition hover:text-indigo-600">{step === 'prompts' ? '返回分镜拆解' : '返回采集与视频选择'} <ChevronRight className="h-3.5 w-3.5 rotate-180" /></button>}
      </main>

      <footer className="mx-auto flex max-w-[1440px] items-center justify-between px-5 pb-7 text-[10px] text-slate-400 sm:px-8"><span>Prompt Library · 个人内部版</span><span>原始素材与分析结果保存在本机</span></footer>
      <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} onSaved={setConfig} />
    </div>
  )
}
