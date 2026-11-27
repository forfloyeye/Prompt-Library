import { useEffect, useMemo, useState } from 'react'
import { createDemoResult, demoVideos } from '@/data/demo'
import { normalizeReferenceUrl, toggleVideoSelection } from '@/lib/workspace'
import type { ReferenceVideo, WorkspaceResult, WorkspaceState } from '@/types'

const STORAGE_KEY = 'prompt-library.workspace.v1'
const initialState: WorkspaceState = { category: '', range: '7', collectLimit: 20, videos: [], result: null }

function readStoredWorkspace(): WorkspaceState {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (!stored) return initialState
    const parsed = JSON.parse(stored) as Partial<WorkspaceState>
    return {
      ...initialState,
      ...parsed,
      videos: Array.isArray(parsed.videos) ? parsed.videos : [],
      result: parsed.result ?? null,
    }
  } catch {
    return initialState
  }
}

async function responseJson<T>(response: Response): Promise<T> {
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(payload.error || '操作失败，请稍后重试')
  return payload as T
}

export function useWorkspace() {
  const [state, setState] = useState<WorkspaceState>(readStoredWorkspace)
  const [isCollecting, setIsCollecting] = useState(false)
  const [isAnalysing, setIsAnalysing] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }, [state])

  const selectedVideos = useMemo(() => state.videos.filter((video) => video.selected), [state.videos])

  const setCategory = (category: string) => setState((current) => ({ ...current, category }))
  const setRange = (range: '7' | '30') => setState((current) => ({ ...current, range }))
  const setCollectLimit = (collectLimit: number) => setState((current) => ({ ...current, collectLimit }))

  const loadExample = () => {
    setState({ category: '保温杯', range: '7', collectLimit: 20, videos: demoVideos, result: null })
    setError('')
    setNotice('已载入保温杯示例，可直接体验分镜拆解与提示词生成。')
  }

  const collect = async () => {
    if (!state.category.trim()) {
      setError('先输入一个商品类目，例如“保温杯”。')
      return false
    }
    setIsCollecting(true)
    setError('')
    setNotice('')
    try {
      const response = await fetch('/api/collect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category: state.category.trim(), range: state.range, limit: state.collectLimit }),
      })
      const payload = await responseJson<{ videos: ReferenceVideo[] }>(response)
      const videos = payload.videos.map((video, index) => ({ ...video, source: 'douyin' as const, selected: index < 3 }))
      setState((current) => ({ ...current, videos, result: null }))
      setNotice(`采集完成，已默认选择前 ${Math.min(3, videos.length)} 条视频。`)
      return true
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '采集失败')
      return false
    } finally {
      setIsCollecting(false)
    }
  }

  const addLink = (input: string) => {
    try {
      const url = normalizeReferenceUrl(input)
      const newVideo: ReferenceVideo = {
        id: crypto.randomUUID(),
        title: state.category ? `${state.category}参考视频` : '手动添加的参考视频',
        author: '手动添加',
        url,
        cover: '',
        views: 0,
        likes: 0,
        source: 'douyin',
        selected: selectedVideos.length < 3,
        productTitle: state.category,
      }
      setState((current) => ({ ...current, videos: [newVideo, ...current.videos], result: null }))
      setError('')
      setNotice('视频链接已添加。真实 AI 分析需要可下载的视频文件；也可以直接上传本地视频。')
      return true
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '链接无效')
      return false
    }
  }

  const uploadVideo = async (file: File) => {
    setError('')
    setNotice('')
    const body = new FormData()
    body.append('video', file)
    body.append('category', state.category)
    try {
      const response = await fetch('/api/videos/upload', { method: 'POST', body })
      const payload = await responseJson<{ video: ReferenceVideo }>(response)
      const video = { ...payload.video, selected: selectedVideos.length < 3 }
      setState((current) => ({ ...current, videos: [video, ...current.videos], result: null }))
      setNotice(`已上传 ${file.name}，可以直接开始 AI 分析。`)
      return true
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '上传失败')
      return false
    }
  }

  const toggleVideo = (id: string) => {
    const target = state.videos.find((video) => video.id === id)
    if (target && !target.selected && selectedVideos.length >= 3) {
      setNotice('MVP 每次最多分析 3 条视频，请先取消一条已选视频。')
      return
    }
    setState((current) => ({ ...current, videos: toggleVideoSelection(current.videos, id), result: null }))
  }

  const removeVideo = (id: string) => {
    setState((current) => ({ ...current, videos: current.videos.filter((video) => video.id !== id), result: null }))
  }

  const analyse = async (): Promise<WorkspaceResult | null> => {
    if (!selectedVideos.length) {
      setError('请至少选择 1 条参考视频。')
      return null
    }
    setIsAnalysing(true)
    setError('')
    setNotice('')
    try {
      let result: WorkspaceResult
      if (selectedVideos.every((video) => video.source === 'example')) {
        await new Promise((resolve) => window.setTimeout(resolve, 1200))
        result = createDemoResult(selectedVideos)
      } else {
        const response = await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ category: state.category, videos: selectedVideos }),
        })
        result = await responseJson<WorkspaceResult>(response)
      }
      setState((current) => ({ ...current, result }))
      return result
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '分析失败')
      return null
    } finally {
      setIsAnalysing(false)
    }
  }

  const reset = () => {
    setState(initialState)
    setError('')
    setNotice('')
  }

  return {
    ...state,
    selectedVideos,
    isCollecting,
    isAnalysing,
    error,
    notice,
    setError,
    setNotice,
    setCategory,
    setRange,
    setCollectLimit,
    loadExample,
    collect,
    addLink,
    uploadVideo,
    toggleVideo,
    removeVideo,
    analyse,
    reset,
  }
}
