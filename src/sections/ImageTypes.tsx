import { useState } from 'react'
import { FileImage, Plus, X } from 'lucide-react'
import type { BusinessScene } from '@/types/image'
import type { useLibrary } from '@/hooks/useLibrary'

type Library = ReturnType<typeof useLibrary>
const scenes: BusinessScene[] = ['AI 主图', 'AI 详情图', '整套商品图']

export function ImageTypes({ library }: { library: Library }) {
  const [scene, setScene] = useState<BusinessScene>('AI 主图')
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [draft, setDraft] = useState({ name: '', purpose: '', composition: '', aspectRatio: '1:1' })
  const types = library.imageTypes.filter((type) => type.scene === scene)

  const add = async () => {
    if (!draft.name.trim()) return setError('请输入图片类型名称')
    setSaving(true); setError('')
    try {
      await library.addImageType({ ...draft, scene })
      setDraft({ name: '', purpose: '', composition: '', aspectRatio: '1:1' }); setOpen(false)
    } catch (reason) { setError(reason instanceof Error ? reason.message : '新增失败') } finally { setSaving(false) }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between"><div><h1 className="text-xl font-semibold text-slate-900">场景与图片类型</h1><p className="mt-1 text-xs text-slate-500">维护提示词的分类标准，让不同业务场景持续沉淀可复用资产</p></div><button type="button" onClick={() => setOpen(true)} className="flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-xs font-medium text-white"><Plus className="h-4 w-4" />新增图片类型</button></div>
      <div className="grid grid-cols-3 gap-4">{scenes.map((item) => <button key={item} type="button" onClick={() => setScene(item)} className={`rounded-xl border bg-white p-4 text-left transition ${scene === item ? 'border-blue-400 ring-2 ring-blue-100' : 'border-slate-200 hover:border-slate-300'}`}><div className="flex items-center justify-between"><span className="text-sm font-semibold text-slate-800">{item}</span><FileImage className={`h-4 w-4 ${scene === item ? 'text-blue-600' : 'text-slate-400'}`} /></div><p className="mt-2 text-[11px] text-slate-400">{library.imageTypes.filter((type) => type.scene === item).length} 种图片类型 · {library.assets.filter((asset) => asset.scene === item).length} 条资产</p></button>)}</div>
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4"><div><h2 className="text-sm font-semibold text-slate-800">{scene}</h2><p className="mt-1 text-[10px] text-slate-400">图片类型定义、构图建议与资产数量</p></div><span className="text-[11px] text-slate-400">{types.length} 种类型</span></div>
        <table className="w-full text-left"><thead><tr className="border-b border-slate-200 bg-slate-50 text-[10px] text-slate-500"><th className="px-5 py-3 font-medium">图片类型</th><th className="px-4 py-3 font-medium">主要用途</th><th className="px-4 py-3 font-medium">推荐画面结构</th><th className="px-4 py-3 font-medium">常见比例</th><th className="px-4 py-3 font-medium">资产数量</th><th className="px-4 py-3 font-medium">来源</th></tr></thead><tbody className="divide-y divide-slate-100">{types.map((type) => <tr key={type.id} className="text-xs"><td className="px-5 py-3.5 font-medium text-slate-700">{type.name}</td><td className="max-w-[220px] px-4 py-3.5 text-[11px] leading-5 text-slate-500">{type.purpose || '—'}</td><td className="max-w-[240px] px-4 py-3.5 text-[11px] leading-5 text-slate-500">{type.composition || '—'}</td><td className="px-4 py-3.5 text-slate-500">{type.aspectRatio}</td><td className="px-4 py-3.5"><span className="rounded bg-blue-50 px-2 py-1 text-[10px] text-blue-700">{library.assets.filter((asset) => asset.scene === type.scene && asset.imageType === type.name).length}</span></td><td className="px-4 py-3.5 text-[10px] text-slate-400">{type.builtIn ? '系统内置' : '自定义'}</td></tr>)}</tbody></table>
      </section>

      {open && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 p-5"><div className="w-[520px] rounded-xl bg-white shadow-2xl"><div className="flex items-center justify-between border-b border-slate-200 px-5 py-4"><div><h2 className="text-sm font-semibold text-slate-800">新增图片类型</h2><p className="mt-1 text-[10px] text-slate-400">归属场景：{scene}</p></div><button type="button" onClick={() => setOpen(false)} className="text-slate-400"><X className="h-4 w-4" /></button></div><div className="space-y-4 p-5"><label className="block text-[11px] font-medium text-slate-600">类型名称<input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} placeholder="例如：用户评价图" className="input-admin mt-2" /></label><label className="block text-[11px] font-medium text-slate-600">主要用途<textarea value={draft.purpose} onChange={(event) => setDraft({ ...draft, purpose: event.target.value })} rows={2} className="input-admin mt-2 resize-none" /></label><label className="block text-[11px] font-medium text-slate-600">推荐画面结构<textarea value={draft.composition} onChange={(event) => setDraft({ ...draft, composition: event.target.value })} rows={2} className="input-admin mt-2 resize-none" /></label><label className="block text-[11px] font-medium text-slate-600">常见比例<select value={draft.aspectRatio} onChange={(event) => setDraft({ ...draft, aspectRatio: event.target.value })} className="input-admin mt-2"><option>1:1</option><option>3:4</option><option>4:3</option><option>16:9</option><option>9:16</option></select></label>{error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-[11px] text-rose-600">{error}</p>}</div><div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3"><button type="button" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 text-[11px] text-slate-500">取消</button><button type="button" disabled={saving} onClick={() => void add()} className="rounded-lg bg-blue-600 px-4 py-2 text-[11px] font-medium text-white">{saving ? '保存中' : '保存类型'}</button></div></div></div>}
    </div>
  )
}
