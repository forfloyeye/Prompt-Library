import { useEffect, useState } from 'react'
import { KeyRound, LoaderCircle, Save, Settings2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'

export interface ClientConfig {
  baseUrl: string
  visionModel: string
  transcriptionModel: string
  collectorUrl: string
  taobaoCollectorUrl: string
  hasApiKey: boolean
}

const emptyConfig: ClientConfig = { baseUrl: '', visionModel: '', transcriptionModel: '', collectorUrl: '', taobaoCollectorUrl: '', hasApiKey: false }

export function SettingsDialog({ open, onOpenChange, onSaved }: { open: boolean; onOpenChange: (open: boolean) => void; onSaved: (config: ClientConfig) => void }) {
  const [config, setConfig] = useState<ClientConfig>(emptyConfig)
  const [apiKey, setApiKey] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setLoading(true)
    setError('')
    fetch('/api/config')
      .then(async (response) => {
        const payload = await response.json()
        if (!response.ok) throw new Error(payload.error || '读取设置失败')
        setConfig({ ...emptyConfig, ...payload })
      })
      .catch((reason) => setError(reason instanceof Error ? reason.message : '读取设置失败'))
      .finally(() => setLoading(false))
  }, [open])

  const save = async () => {
    setSaving(true)
    setError('')
    try {
      const response = await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...config, apiKey }),
      })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || '保存设置失败')
      setConfig(payload)
      setApiKey('')
      onSaved(payload)
      onOpenChange(false)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '保存设置失败')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl border-slate-200 p-0 sm:max-w-[560px]">
        <DialogHeader className="border-b border-slate-100 px-6 py-5 text-left">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600"><Settings2 className="h-4 w-4" /></span>
            <div><DialogTitle className="text-base">模型与采集设置</DialogTitle><DialogDescription className="mt-1 text-xs">配置仅保存在本机，不会上传到代码仓库。</DialogDescription></div>
          </div>
        </DialogHeader>
        {loading ? <div className="flex h-56 items-center justify-center text-slate-400"><LoaderCircle className="animate-spin" /></div> : (
          <div className="space-y-5 px-6 py-5">
            <div>
              <h3 className="text-sm font-semibold text-slate-800">AI 分析模型</h3>
              <p className="mt-1 text-xs leading-5 text-slate-400">使用兼容 OpenAI Chat Completions 的多模态接口。真实商品图文分析需要 API 地址、密钥和视觉模型。</p>
            </div>
            <label className="block text-xs font-medium text-slate-600">API 地址
              <Input value={config.baseUrl} onChange={(event) => setConfig({ ...config, baseUrl: event.target.value })} placeholder="https://api.example.com/v1" className="mt-2 h-10 rounded-xl shadow-none" />
            </label>
            <label className="block text-xs font-medium text-slate-600">API Key
              <div className="relative mt-2"><KeyRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><Input type="password" value={apiKey} onChange={(event) => setApiKey(event.target.value)} placeholder={config.hasApiKey ? '已保存，留空则保持不变' : '输入你的 API Key'} className="h-10 rounded-xl pl-9 shadow-none" /></div>
            </label>
            <label className="block text-xs font-medium text-slate-600">视觉模型
              <Input value={config.visionModel} onChange={(event) => setConfig({ ...config, visionModel: event.target.value })} placeholder="你的视觉模型名称" className="mt-2 h-10 rounded-xl shadow-none" />
            </label>
            <div className="space-y-4 border-t border-slate-100 pt-5">
              <div><h3 className="text-sm font-semibold text-slate-800">平台采集服务（可选）</h3><p className="mt-1 text-xs leading-5 text-slate-400">分别用于淘宝、抖音商品搜索和链接详情解析。未配置时，链接导入会尝试读取公开页面。</p></div>
              <label className="block text-xs font-medium text-slate-600">淘宝采集服务<Input value={config.taobaoCollectorUrl} onChange={(event) => setConfig({ ...config, taobaoCollectorUrl: event.target.value })} placeholder="https://your-collector.example.com/taobao" className="mt-2 h-10 rounded-xl shadow-none" /></label>
              <label className="block text-xs font-medium text-slate-600">抖音采集服务<Input value={config.collectorUrl} onChange={(event) => setConfig({ ...config, collectorUrl: event.target.value })} placeholder="https://your-collector.example.com/douyin" className="mt-2 h-10 rounded-xl shadow-none" /></label>
            </div>
            {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-600">{error}</p>}
          </div>
        )}
        <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50/70 px-6 py-4">
          <Button variant="ghost" onClick={() => onOpenChange(false)} className="rounded-xl">取消</Button>
          <Button disabled={saving || loading} onClick={() => void save()} className="rounded-xl bg-blue-600 hover:bg-blue-700">{saving ? <LoaderCircle className="animate-spin" /> : <Save />}保存设置</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
