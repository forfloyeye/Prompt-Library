import { useMemo, useState } from 'react'
import { ChevronDown, ChevronRight, Folder, FolderOpen, Plus, Search, X } from 'lucide-react'
import type { CategoryDefinition, CategoryNode } from '@/types/image'

export function CategoryTree({ nodes, selectedId, onSelect, onAdd }: {
  nodes: CategoryNode[]
  selectedId: string
  onSelect: (node: CategoryNode) => void
  onAdd: (input: Partial<CategoryDefinition>) => Promise<CategoryDefinition>
}) {
  const [query, setQuery] = useState('')
  const [collapsed, setCollapsed] = useState<string[]>([])
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [parentId, setParentId] = useState('')
  const [aliases, setAliases] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const filtered = useMemo(() => {
    if (!query.trim()) return nodes
    const search = query.trim().toLowerCase()
    const filterNodes = (items: CategoryNode[]): CategoryNode[] => items.flatMap((node) => {
      const children = filterNodes(node.children)
      return node.path.toLowerCase().includes(search) || children.length ? [{ ...node, children }] : []
    })
    return filterNodes(nodes)
  }, [nodes, query])

  const flat = useMemo(() => {
    const result: CategoryNode[] = []
    const walk = (items: CategoryNode[]) => items.forEach((node) => { result.push(node); walk(node.children) })
    walk(nodes)
    return result
  }, [nodes])

  const add = async () => {
    if (!name.trim()) return setError('请输入类目名称')
    setSaving(true); setError('')
    try {
      await onAdd({ name: name.trim(), parentId: parentId || null, aliases: aliases.split(/[，,]/).map((item) => item.trim()).filter(Boolean), platformMappings: [] })
      setName(''); setAliases(''); setAdding(false)
    } catch (reason) { setError(reason instanceof Error ? reason.message : '新增类目失败') } finally { setSaving(false) }
  }

  return (
    <aside className="h-fit overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_7px_24px_rgba(15,23,42,.03)]">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5"><div><h2 className="text-xs font-semibold text-slate-800">内部类目</h2><p className="mt-0.5 text-[9px] text-slate-400">参考淘宝 / 抖店结构</p></div><button type="button" title="新增类目" onClick={() => setAdding(!adding)} className="rounded-lg p-1.5 text-slate-400 hover:bg-blue-50 hover:text-blue-600">{adding ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}</button></div>
      <div className="p-3"><div className="relative"><Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索类目" className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-[11px] outline-none focus:border-blue-300 focus:bg-white" /></div></div>
      {adding && <div className="mx-3 mb-3 space-y-2 rounded-xl bg-slate-50 p-3"><input value={name} onChange={(event) => setName(event.target.value)} placeholder="类目名称" className="input-admin bg-white" /><select value={parentId} onChange={(event) => setParentId(event.target.value)} className="input-admin bg-white"><option value="">作为一级类目</option>{flat.map((node) => <option key={node.id} value={node.id}>{node.path}</option>)}</select><input value={aliases} onChange={(event) => setAliases(event.target.value)} placeholder="别名，多个用逗号分隔（可选）" className="input-admin bg-white" />{error && <p className="text-[10px] text-rose-600">{error}</p>}<button type="button" disabled={saving} onClick={() => void add()} className="h-8 w-full rounded-lg bg-blue-600 text-[11px] font-medium text-white">{saving ? '保存中' : '保存类目'}</button></div>}
      <div className="max-h-[calc(100vh-330px)] overflow-y-auto px-2 pb-3">
        {filtered.map((node) => <TreeNode key={node.id} node={node} depth={0} selectedId={selectedId} query={query} collapsed={collapsed} onToggle={(id) => setCollapsed((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])} onSelect={onSelect} />)}
        {!filtered.length && <p className="px-3 py-8 text-center text-[11px] text-slate-400">没有匹配的类目</p>}
      </div>
    </aside>
  )
}

function TreeNode({ node, depth, selectedId, query, collapsed, onToggle, onSelect }: {
  node: CategoryNode; depth: number; selectedId: string; query: string; collapsed: string[]; onToggle: (id: string) => void; onSelect: (node: CategoryNode) => void
}) {
  const isCollapsed = collapsed.includes(node.id) && !query
  const selected = selectedId === node.id
  return <div>
    <div className={`group flex h-9 items-center rounded-xl pr-2 transition ${selected ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-50'}`} style={{ paddingLeft: `${depth * 12 + 4}px` }}>
      {node.children.length ? <button type="button" aria-label={`${isCollapsed ? '展开' : '收起'} ${node.name}`} onClick={() => onToggle(node.id)} className="flex h-6 w-6 shrink-0 items-center justify-center text-slate-400">{isCollapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}</button> : <span className="w-6 shrink-0" />}
      <button type="button" aria-label={`选择类目 ${node.path}`} onClick={() => onSelect(node)} className="flex min-w-0 flex-1 items-center gap-2 text-left text-[11px] font-medium">
        {node.children.length ? (isCollapsed ? <Folder className="h-3.5 w-3.5 shrink-0 text-slate-400" /> : <FolderOpen className="h-3.5 w-3.5 shrink-0 text-blue-400" />) : <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${selected ? 'bg-blue-600' : 'bg-slate-300'}`} />}
        <span className="truncate">{node.name}</span><span className={`ml-auto rounded-md px-1.5 py-0.5 text-[9px] ${selected ? 'bg-white text-blue-600' : 'bg-slate-50 text-slate-400'}`}>{node.assetCount}</span>
      </button>
    </div>
    {!isCollapsed && node.children.map((child) => <TreeNode key={child.id} node={child} depth={depth + 1} selectedId={selectedId} query={query} collapsed={collapsed} onToggle={onToggle} onSelect={onSelect} />)}
  </div>
}
