import type { PromptSet, ReferenceVideo, WorkspaceResult } from '@/types'

export function toggleVideoSelection(videos: ReferenceVideo[], id: string): ReferenceVideo[] {
  const target = videos.find((video) => video.id === id)
  if (!target) return videos
  if (!target.selected && videos.filter((video) => video.selected).length >= 3) return videos
  return videos.map((video) => video.id === id ? { ...video, selected: !video.selected } : video)
}

export function formatMetric(value: number): string {
  if (value >= 100000000) return `${(value / 100000000).toFixed(1)}亿`
  if (value >= 10000) return `${(value / 10000).toFixed(1)}万`
  return String(value)
}

export function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
  const remainder = Math.floor(seconds % 60)
  return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`
}

export function normalizeReferenceUrl(input: string): string {
  const value = input.trim()
  if (!value) throw new Error('请输入视频链接')
  try {
    const url = new URL(value)
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error('invalid protocol')
    return url.toString()
  } catch {
    throw new Error('请输入有效的 http/https 视频链接')
  }
}

export function promptSetToText(promptSet: PromptSet): string {
  const shots = promptSet.shots.map((shot) => [
    `镜头 ${shot.index}｜${shot.timing}`,
    `画面：${shot.visual}`,
    `口播/字幕：${shot.speech}`,
    `生视频提示词：${shot.prompt}`,
  ].join('\n')).join('\n\n')

  return [
    `# ${promptSet.name}`,
    promptSet.summary,
    '## 完整视频提示词',
    promptSet.fullPrompt,
    '## 分镜提示词',
    shots,
    '## 商品一致性及负面约束',
    promptSet.negativePrompt,
  ].join('\n\n')
}

export function parseWorkspaceImport(text: string): { category: string; videos: ReferenceVideo[]; result?: WorkspaceResult } {
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    throw new Error('导入文件不是有效的 JSON')
  }
  if (!value || typeof value !== 'object' || !('category' in value) || typeof value.category !== 'string') {
    throw new Error('导入文件缺少类目信息')
  }
  if (!('videos' in value) || !Array.isArray(value.videos)) {
    throw new Error('导入文件缺少视频列表')
  }
  return value as { category: string; videos: ReferenceVideo[]; result?: WorkspaceResult }
}
