export type VideoSource = 'douyin' | 'upload' | 'example'

export interface ReferenceVideo {
  id: string
  title: string
  author: string
  url: string
  cover: string
  views: number
  likes: number
  sales?: number
  productTitle?: string
  publishedAt?: string
  source: VideoSource
  selected: boolean
  fileUrl?: string
}

export interface Shot {
  id: string
  start: number
  end: number
  keyframe: string
  visual: string
  speech: string
  subtitles: string
  purpose: string
}

export interface VideoAnalysis {
  videoId: string
  productSummary: string
  overallSummary: string
  hook: string
  reusableMethod: string
  shots: Shot[]
}

export interface PromptShot {
  index: number
  timing: string
  visual: string
  speech: string
  prompt: string
}

export type PromptDirection = 'adapt' | 'selling-point' | 'scenario'

export interface PromptSet {
  id: string
  direction: PromptDirection
  name: string
  summary: string
  fullPrompt: string
  shots: PromptShot[]
  negativePrompt: string
}

export interface WorkspaceResult {
  analyses: VideoAnalysis[]
  promptSets: PromptSet[]
  isExample: boolean
  generatedAt: string
}

export interface WorkspaceState {
  category: string
  range: '7' | '30'
  collectLimit: number
  videos: ReferenceVideo[]
  result: WorkspaceResult | null
}
