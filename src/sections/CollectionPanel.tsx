import { useRef, useState } from 'react'
import {
  Check,
  Clock3,
  Eye,
  FlaskConical,
  Link2,
  LoaderCircle,
  Play,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  ThumbsUp,
  Trash2,
  Upload,
  Video,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { formatMetric } from '@/lib/workspace'
import type { useWorkspace } from '@/hooks/useWorkspace'

type Workspace = ReturnType<typeof useWorkspace>

export function CollectionPanel({ workspace, onAnalyse }: { workspace: Workspace; onAnalyse: () => void }) {
  const [url, setUrl] = useState('')
  const [uploading, setUploading] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  const addUrl = () => {
    if (workspace.addLink(url)) setUrl('')
  }

  const upload = async (file?: File) => {
    if (!file) return
    if (!file.type.startsWith('video/')) {
      workspace.setError('请选择 MP4、MOV 等视频文件。')
      return
    }
    setUploading(true)
    await workspace.uploadVideo(file)
    setUploading(false)
    if (fileInput.current) fileInput.current.value = ''
  }

  return (
    <div className="space-y-5">
      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,.03)]">
        <div className="border-b border-slate-100 px-6 py-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">找到同赛道参考视频</h2>
              <p className="mt-1 text-sm text-slate-500">输入类目，采集抖音带货内容，默认选取前 3 条。</p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
              <span className="h-1.5 w-1.5 rounded-full bg-rose-500" /> 抖音
            </span>
          </div>
        </div>

        <div className="p-6">
          <form onSubmit={(event) => { event.preventDefault(); void workspace.collect() }} className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={workspace.category}
                onChange={(event) => workspace.setCategory(event.target.value)}
                placeholder="输入商品或类目，例如：保温杯"
                className="h-11 rounded-xl border-slate-200 pl-10 text-[15px] shadow-none focus-visible:ring-indigo-100"
              />
            </div>
            <Button type="submit" disabled={workspace.isCollecting} className="h-11 rounded-xl bg-indigo-600 px-6 hover:bg-indigo-700">
              {workspace.isCollecting ? <LoaderCircle className="animate-spin" /> : <Search />}
              {workspace.isCollecting ? '正在采集' : '开始采集'}
            </Button>
          </form>

          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
            <div className="flex items-center gap-2 text-slate-500">
              <Clock3 className="h-4 w-4" /> 发布时间
              <div className="ml-1 flex rounded-lg bg-slate-100 p-1">
                {(['7', '30'] as const).map((range) => (
                  <button
                    key={range}
                    type="button"
                    onClick={() => workspace.setRange(range)}
                    className={`rounded-md px-3 py-1 text-xs font-medium transition ${workspace.range === range ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
                  >
                    最近 {range} 天
                  </button>
                ))}
              </div>
            </div>
            <label className="flex items-center gap-2 text-slate-500">
              采集数量
              <select
                value={workspace.collectLimit}
                onChange={(event) => workspace.setCollectLimit(Number(event.target.value))}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-indigo-400"
              >
                <option value={10}>10 条</option>
                <option value={20}>20 条</option>
                <option value={30}>30 条</option>
              </select>
            </label>
          </div>

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-100" />
            <span className="text-xs text-slate-400">也可以直接添加已有素材</span>
            <div className="h-px flex-1 bg-slate-100" />
          </div>

          <div className="grid gap-3 lg:grid-cols-[1fr_auto]">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Link2 className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  value={url}
                  onChange={(event) => setUrl(event.target.value)}
                  onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addUrl() } }}
                  placeholder="粘贴抖音视频链接"
                  className="h-10 rounded-xl border-slate-200 pl-10 shadow-none"
                />
              </div>
              <Button type="button" variant="outline" onClick={addUrl} className="h-10 rounded-xl border-slate-200">
                <Plus /> 添加
              </Button>
            </div>
            <input ref={fileInput} type="file" accept="video/*" className="hidden" onChange={(event) => void upload(event.target.files?.[0])} />
            <Button type="button" variant="outline" disabled={uploading} onClick={() => fileInput.current?.click()} className="h-10 rounded-xl border-slate-200">
              {uploading ? <LoaderCircle className="animate-spin" /> : <Upload />}
              {uploading ? '上传中' : '上传本地视频'}
            </Button>
          </div>

          <button type="button" onClick={workspace.loadExample} className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 transition hover:text-indigo-800">
            <FlaskConical className="h-3.5 w-3.5" /> 没有素材？载入保温杯示例体验完整流程
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,.03)]">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-semibold text-slate-900">参考视频</h2>
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">已选 {workspace.selectedVideos.length}/3</span>
          </div>
          <span className="text-xs text-slate-400">点击卡片选择或取消</span>
        </div>

        {workspace.videos.length === 0 ? (
          <div className="flex min-h-56 flex-col items-center justify-center px-6 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400"><Video className="h-5 w-5" /></div>
            <p className="mt-4 text-sm font-medium text-slate-700">还没有参考视频</p>
            <p className="mt-1 text-xs text-slate-400">采集、粘贴链接或上传视频后，在这里选择要分析的内容</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {workspace.videos.map((video, index) => (
              <div
                key={video.id}
                role="checkbox"
                aria-checked={video.selected}
                tabIndex={0}
                onClick={() => workspace.toggleVideo(video.id)}
                onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') workspace.toggleVideo(video.id) }}
                className={`group relative flex cursor-pointer gap-4 px-6 py-4 transition ${video.selected ? 'bg-indigo-50/45' : 'hover:bg-slate-50'}`}
              >
                <div className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${video.selected ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 bg-white text-transparent'}`}>
                  <Check className="h-3.5 w-3.5" strokeWidth={3} />
                </div>
                <div className="relative h-[76px] w-[124px] shrink-0 overflow-hidden rounded-xl bg-slate-100">
                  {video.cover ? <img src={video.cover} alt="" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center bg-gradient-to-br from-slate-200 to-slate-100 text-slate-400"><Play /></div>}
                  <div className="absolute inset-0 flex items-center justify-center bg-black/5"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm"><Play className="ml-0.5 h-3 w-3 fill-current" /></span></div>
                </div>
                <div className="min-w-0 flex-1 py-0.5">
                  <div className="flex items-start gap-2">
                    <h3 className="line-clamp-1 text-sm font-medium text-slate-900">{video.title}</h3>
                    {video.source === 'example' && <span className="shrink-0 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">示例</span>}
                    {video.source === 'upload' && <span className="shrink-0 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700">本地</span>}
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{video.author}{video.productTitle ? ` · ${video.productTitle}` : ''}</p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-4 text-[11px] text-slate-400">
                    {video.views > 0 && <span className="inline-flex items-center gap-1"><Eye className="h-3.5 w-3.5" />{formatMetric(video.views)}</span>}
                    {video.likes > 0 && <span className="inline-flex items-center gap-1"><ThumbsUp className="h-3.5 w-3.5" />{formatMetric(video.likes)}</span>}
                    {!!video.sales && <span className="inline-flex items-center gap-1"><ShoppingBag className="h-3.5 w-3.5" />已售 {formatMetric(video.sales)}</span>}
                    {video.views === 0 && <span>{video.fileUrl ? '视频已就绪，可开始分析' : '链接已保存，分析时可能需要上传视频文件'}</span>}
                  </div>
                </div>
                <div className="flex shrink-0 flex-col items-end justify-between">
                  <span className="text-[11px] text-slate-400">#{index + 1}</span>
                  <div className="flex items-center gap-1">
                    {video.url && <button type="button" aria-label="打开原视频" title="打开原视频" onClick={(event) => { event.stopPropagation(); window.open(video.url, '_blank', 'noopener,noreferrer') }} className="rounded-lg p-1.5 text-slate-400 transition hover:bg-indigo-50 hover:text-indigo-600">
                      <Link2 className="h-4 w-4" />
                    </button>}
                    <button type="button" title="移除视频" onClick={(event) => { event.stopPropagation(); workspace.removeVideo(video.id) }} className="rounded-lg p-1.5 text-slate-300 opacity-0 transition hover:bg-rose-50 hover:text-rose-500 group-hover:opacity-100">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {workspace.videos.length > 0 && (
          <div className="flex flex-col items-center justify-between gap-3 rounded-b-2xl border-t border-slate-100 bg-slate-50/70 px-6 py-4 sm:flex-row">
            <p className="text-xs text-slate-500">将分析选中的 {workspace.selectedVideos.length} 条视频，并生成 3 套差异化方案</p>
            <Button disabled={workspace.isAnalysing} onClick={onAnalyse} className="h-10 rounded-xl bg-indigo-600 px-5 hover:bg-indigo-700">
              {workspace.isAnalysing ? <LoaderCircle className="animate-spin" /> : <Sparkles />}
              {workspace.isAnalysing ? '正在拆解并生成提示词…' : '分析并生成 3 套提示词'}
            </Button>
          </div>
        )}
      </section>
    </div>
  )
}
