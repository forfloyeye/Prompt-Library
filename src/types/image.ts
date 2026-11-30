export type BusinessScene = 'AI 主图' | 'AI 详情图' | '整套商品图'
export type PromptStatus = 'draft' | 'verified'

export interface ModelVariant { id: string; tool: string; prompt: string; negativePrompt: string; updatedAt: string }
export interface ReferenceProduct { id: string; title: string; url: string; mainImage: string; detailImages: string[] }

export interface PromptSource {
  title: string
  url: string
  sales?: number
  analysis: string
  images: string[]
  products?: ReferenceProduct[]
}

export interface PromptAsset {
  id: string
  name: string
  category: string
  scene: BusinessScene
  imageType: string
  status: PromptStatus
  createdAt: string
  updatedAt: string
  summary: string
  basePrompt: string
  negativePrompt: string
  productConstraints: string
  validationNotes: string
  analysisRunId?: string
  source: PromptSource
  modelVariants?: ModelVariant[]
  isExample?: boolean
}

export interface ImageTypeDefinition {
  id: string
  name: string
  scene: BusinessScene
  purpose: string
  composition: string
  aspectRatio: string
  builtIn: boolean
  createdAt: string
}

export interface LibraryFilters { search?: string; category?: string; scene?: string; imageType?: string; status?: string }

export interface ProductReference {
  id: string
  title: string
  url: string
  price?: number
  sales?: number
  shop: string
  mainImage: string
  detailImages: string[]
  productText: string
  source: 'taobao' | 'douyin' | 'manual' | 'example'
  selected: boolean
}

export interface CategoryProduct extends ProductReference {
  category: string
  status: 'active'
  addedAt: string
  lastAnalyzedAt: string
}

export interface ProductImageAnalysis {
  productId: string
  productSummary: string
  audience: string
  visualSummary: string
  composition: string
  lighting: string
  reusableMethods: string
  avoidCopying: string
  extractedPrompt: string
  evidenceWarning: string
}

export interface CategoryDefinition { id: string; name: string; parentId: string | null; platformMappings: string[]; aliases: string[]; createdAt: string }
export interface CategoryNode { id: string; name: string; path: string; parentId: string | null; children: CategoryNode[]; categoryKeys: string[]; assetCount: number }

export interface AnalysisRun {
  id: string
  category: string
  createdAt: string
  productIds: string[]
  productSnapshot: CategoryProduct[]
  analyses: ProductImageAnalysis[]
  candidateIds: string[]
  summary: string
}

export interface ImageAnalysisResult { analyses: ProductImageAnalysis[]; candidates: PromptAsset[]; analysisRunId?: string }
