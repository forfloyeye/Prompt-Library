import { useState } from 'react'
import { Check, CheckCircle2, Copy, ExternalLink, FileImage, Pencil, Plus, Save, Trash2, X } from 'lucide-react'
import type { PromptAsset } from '@/types/image'

export function PromptDrawer({ asset, onClose, onUpdate, onDelete }: {
  asset: PromptAsset
  onClose: () => void
  onUpdate: (id: string, patch: Partial<PromptAsset>) => Promise<PromptAsset>
  onDelete: (id: string) => Promise<void>
}) {
  const [draft, setDraft] = useState(asset)
  const [editing, setEditing] = useState(false)
  const [copied, setCopied] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const copy = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text)
    setCopied(id)
    window.setTimeout(() => setCopied(''), 1500)
  }
  const save = async () => {
    setSaving(true); setError('')
    try { await onUpdate(asset.id, draft); setEditing(false) } catch (reason) { setError(reason instanceof Error ? reason.message : '保存失败') } finally { setSaving(false) }
  }
  const verify = async () => {
    try { await onUpdate(asset.id, { status: asset.status === 'verified' ? 'draft' : 'verified' }) } catch (reason) { setError(reason instanceof Error ? reason.message : '状态更新失败') }
  }
  const remove = async () => {
    if (!window.confirm(`确定删除“${asset.name}”吗？`)) return
    await onDelete(asset.id)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50">
      <button type="button" aria-label="关闭详情" onClick={onClose} className="absolute inset-0 bg-slate-900/20 backdrop-blur-[2px]" />
      <aside className="absolute inset-y-3 right-3 flex w-[650px] max-w-[calc(100%-40px)] flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_24px_70px_rgba(15,23,42,.18)]">
        <header className="border-b border-slate-200/80 bg-gradient-to-br from-white to-blue-50/30 px-5 py-4">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2"><span className="rounded bg-blue-50 px-2 py-1 text-[10px] font-medium text-blue-700">{asset.scene}</span><span className="rounded bg-slate-100 px-2 py-1 text-[10px] text-slate-600">{asset.imageType}</span><span className={`rounded-full px-2 py-1 text-[10px] ${asset.status === 'verified' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>{asset.status === 'verified' ? '已验证' : '草稿'}</span></div>
              <h2 className="mt-3 truncate text-lg font-semibold text-slate-900">{asset.name}</h2>
              <p className="mt-1 text-[11px] text-slate-400">{asset.category} · 更新于 {new Date(asset.updatedAt).toLocaleString('zh-CN')}</p>
            </div>
            <button type="button" onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X className="h-4 w-4" /></button>
          </div>
          <div className="mt-4 flex items-center gap-2">
            <button type="button" onClick={() => setEditing(!editing)} className="flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-[11px] font-medium text-slate-600 hover:border-blue-300 hover:text-blue-600">{editing ? <X className="h-3.5 w-3.5" /> : <Pencil className="h-3.5 w-3.5" />}{editing ? '取消编辑' : '编辑'}</button>
            {editing ? <button type="button" disabled={saving} onClick={() => void save()} className="flex h-8 items-center gap-1.5 rounded-lg bg-blue-600 px-3 text-[11px] font-medium text-white hover:bg-blue-700"><Save className="h-3.5 w-3.5" />{saving ? '保存中' : '保存修改'}</button> : <button type="button" onClick={() => void copy('full', `${draft.basePrompt}\n\n负面约束：${draft.negativePrompt}\n\n商品一致性：${draft.productConstraints}`)} className="flex h-8 items-center gap-1.5 rounded-lg bg-blue-600 px-3 text-[11px] font-medium text-white hover:bg-blue-700">{copied === 'full' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}复制提示词</button>}
            <button type="button" onClick={() => void verify()} className={`ml-auto flex h-8 items-center gap-1.5 rounded-lg border px-3 text-[11px] font-medium ${asset.status === 'verified' ? 'border-emerald-200 text-emerald-700' : 'border-slate-200 text-slate-600'}`}><CheckCircle2 className="h-3.5 w-3.5" />{asset.status === 'verified' ? '取消验证' : '标记已验证'}</button>
          </div>
          {error && <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-[11px] text-rose-600">{error}</p>}
        </header>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          <section>
            <SectionTitle>资产说明</SectionTitle>
            {editing ? <div className="space-y-3"><Field label="提示词名称"><input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} className="input-admin" /></Field><div className="grid grid-cols-2 gap-3"><Field label="商品类目"><input value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value })} className="input-admin" /></Field><Field label="图片类型"><input value={draft.imageType} onChange={(event) => setDraft({ ...draft, imageType: event.target.value })} className="input-admin" /></Field></div><Field label="创意与适用说明"><textarea value={draft.summary} onChange={(event) => setDraft({ ...draft, summary: event.target.value })} rows={3} className="input-admin resize-none" /></Field></div> : <p className="text-xs leading-6 text-slate-600">{draft.summary || '暂无说明'}</p>}
          </section>

          <section>
            <SectionTitle>通用基础提示词</SectionTitle>
            {editing ? <textarea value={draft.basePrompt} onChange={(event) => setDraft({ ...draft, basePrompt: event.target.value })} rows={7} className="input-admin resize-none font-mono text-[11px] leading-5" /> : <PromptBox text={draft.basePrompt} copied={copied === 'base'} onCopy={() => void copy('base', draft.basePrompt)} />}
          </section>

          <section>
            <div className="flex items-center justify-between"><SectionTitle>生图工具适配（{draft.modelVariants.length}）</SectionTitle>{editing && <button type="button" onClick={() => setDraft({ ...draft, modelVariants: [...draft.modelVariants, { id: crypto.randomUUID(), tool: '通用', prompt: draft.basePrompt, negativePrompt: draft.negativePrompt, updatedAt: new Date().toISOString() }] })} className="flex items-center gap-1 text-[11px] font-medium text-blue-600"><Plus className="h-3.5 w-3.5" />新增适配</button>}</div>
            <div className="mt-3 space-y-3">
              {draft.modelVariants.map((variant, index) => (
                <div key={variant.id} className="rounded-lg border border-slate-200">
                  <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-3 py-2">
                    {editing ? <input value={variant.tool} onChange={(event) => setDraft({ ...draft, modelVariants: draft.modelVariants.map((item, itemIndex) => itemIndex === index ? { ...item, tool: event.target.value } : item) })} className="bg-transparent text-[11px] font-semibold text-slate-700 outline-none" /> : <span className="text-[11px] font-semibold text-slate-700">{variant.tool}</span>}
                    {!editing && <button type="button" onClick={() => void copy(variant.id, variant.prompt)} className="flex items-center gap-1 text-[10px] text-slate-400 hover:text-blue-600">{copied === variant.id ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}复制</button>}
                  </div>
                  {editing ? <textarea value={variant.prompt} onChange={(event) => setDraft({ ...draft, modelVariants: draft.modelVariants.map((item, itemIndex) => itemIndex === index ? { ...item, prompt: event.target.value } : item) })} rows={5} className="w-full resize-none rounded-b-lg px-3 py-2 font-mono text-[11px] leading-5 text-slate-600 outline-none" /> : <p className="whitespace-pre-wrap px-3 py-3 font-mono text-[11px] leading-5 text-slate-600">{variant.prompt}</p>}
                </div>
              ))}
            </div>
          </section>

          <section className="grid gap-4">
            <div><SectionTitle>负面约束</SectionTitle>{editing ? <textarea value={draft.negativePrompt} onChange={(event) => setDraft({ ...draft, negativePrompt: event.target.value })} rows={3} className="input-admin resize-none" /> : <p className="rounded-lg bg-rose-50/60 p-3 text-[11px] leading-5 text-slate-600">{draft.negativePrompt}</p>}</div>
            <div><SectionTitle>商品一致性要求</SectionTitle>{editing ? <textarea value={draft.productConstraints} onChange={(event) => setDraft({ ...draft, productConstraints: event.target.value })} rows={3} className="input-admin resize-none" /> : <p className="rounded-lg bg-blue-50/60 p-3 text-[11px] leading-5 text-slate-600">{draft.productConstraints}</p>}</div>
          </section>

          <section>
            <SectionTitle>参考商品与分析依据</SectionTitle>
            <div className="rounded-lg border border-slate-200 p-3">
              <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-medium text-slate-700">{draft.source.title || '无参考商品'}</p><p className="mt-1 text-[10px] text-slate-400">{draft.source.sales ? `参考销量 ${draft.source.sales.toLocaleString()}` : '手动整理'}</p></div>{draft.source.url && <button type="button" onClick={() => window.open(draft.source.url, '_blank', 'noopener,noreferrer')} className="flex items-center gap-1 text-[10px] text-blue-600"><ExternalLink className="h-3 w-3" />查看来源</button>}</div>
              <p className="mt-3 text-[11px] leading-5 text-slate-500">{draft.source.analysis || '暂无分析记录'}</p>
              {draft.source.images.length > 0 && <div className="mt-3 flex gap-2">{draft.source.images.slice(0, 4).map((image, index) => <div key={`${image}-${index}`} className="h-16 w-16 overflow-hidden rounded-lg border border-slate-100 bg-slate-50">{image ? <img src={image} alt="参考商品" className="h-full w-full object-cover" /> : <FileImage className="m-4 h-8 w-8 text-slate-300" />}</div>)}</div>}
            </div>
          </section>

          <section><SectionTitle>验证备注</SectionTitle>{editing ? <textarea value={draft.validationNotes} onChange={(event) => setDraft({ ...draft, validationNotes: event.target.value })} rows={3} placeholder="记录实际生成效果、适用条件和需要避免的问题" className="input-admin resize-none" /> : <p className="text-xs leading-6 text-slate-500">{draft.validationNotes || '尚未填写验证备注。实际生成验证后，可编辑补充并标记为已验证。'}</p>}</section>
        </div>
        <footer className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-5 py-3"><button type="button" onClick={() => void remove()} className="flex items-center gap-1.5 text-[11px] text-rose-500 hover:text-rose-700"><Trash2 className="h-3.5 w-3.5" />删除资产</button><span className="text-[10px] text-slate-400">资产 ID：{asset.id.slice(0, 12)}</span></footer>
      </aside>
    </div>
  )
}

function SectionTitle({ children }: { children: React.ReactNode }) { return <h3 className="mb-2.5 text-xs font-semibold text-slate-800">{children}</h3> }
function Field({ label, children }: { label: string; children: React.ReactNode }) { return <label className="block text-[10px] font-medium text-slate-500"><span className="mb-1.5 block">{label}</span>{children}</label> }
function PromptBox({ text, copied, onCopy }: { text: string; copied: boolean; onCopy: () => void }) { return <div className="rounded-lg border border-slate-200 bg-slate-50 p-3"><div className="mb-2 flex justify-end"><button type="button" onClick={onCopy} className="flex items-center gap-1 text-[10px] text-slate-400 hover:text-blue-600">{copied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}复制</button></div><p className="whitespace-pre-wrap font-mono text-[11px] leading-5 text-slate-700">{text}</p></div> }
