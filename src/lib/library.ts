import type { ImageTypeDefinition, LibraryFilters, PromptAsset } from '@/types/image'

function allowed(value: string | undefined, expected: string) {
  return !value || value === 'all' || value === expected
}

export function filterPromptAssets(assets: PromptAsset[], filters: LibraryFilters): PromptAsset[] {
  const keyword = filters.search?.trim().toLowerCase() ?? ''
  return assets.filter((asset) => {
    if (!allowed(filters.category, asset.category)) return false
    if (!allowed(filters.scene, asset.scene)) return false
    if (!allowed(filters.imageType, asset.imageType)) return false
    if (!allowed(filters.status, asset.status)) return false
    if (filters.tool && filters.tool !== 'all' && !asset.modelVariants.some((variant) => variant.tool === filters.tool)) return false
    if (keyword && ![asset.name, asset.category, asset.imageType, asset.summary, asset.basePrompt].join(' ').toLowerCase().includes(keyword)) return false
    return true
  })
}

export function getLibraryStats(assets: PromptAsset[], imageTypes: ImageTypeDefinition[]) {
  return {
    total: assets.length,
    verified: assets.filter((asset) => asset.status === 'verified').length,
    imageTypes: imageTypes.length,
    tools: new Set(assets.flatMap((asset) => asset.modelVariants.map((variant) => variant.tool))).size,
  }
}
