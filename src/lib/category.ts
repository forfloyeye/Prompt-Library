import type { CategoryDefinition, CategoryNode, PromptAsset } from '@/types/image'

const knownPaths: Record<string, string> = {
  保温杯: '家居生活/餐饮具/保温杯',
  蓝牙耳机: '数码家电/影音设备/蓝牙耳机',
  耳机: '数码家电/影音设备/蓝牙耳机',
  面膜: '美妆个护/护肤/面膜',
}

export function buildCategoryTree(assets: PromptAsset[], definitions: CategoryDefinition[] = []): CategoryNode[] {
  const roots: CategoryNode[] = []
  const paths = new Map<string, CategoryNode>()

  const ensurePath = (path: string, categoryKey = '') => {
    let parentId: string | null = null
    let currentPath = ''
    for (const name of path.split('/')) {
      currentPath = currentPath ? `${currentPath}/${name}` : name
      let node = paths.get(currentPath)
      if (!node) {
        node = { id: currentPath, name, path: currentPath, parentId, children: [], categoryKeys: [], assetCount: 0 }
        paths.set(currentPath, node)
        if (parentId) paths.get(parentId)?.children.push(node)
        else roots.push(node)
      }
      parentId = currentPath
    }
    const leaf = paths.get(parentId ?? '')
    if (leaf && categoryKey && !leaf.categoryKeys.includes(categoryKey)) leaf.categoryKeys.push(categoryKey)
  }

  definitions.forEach((definition) => ensurePath(definition.parentId ? `${definition.parentId}/${definition.name}` : definition.name))
  const assetCategories = [...new Set(assets.map((asset) => asset.category))]
  assetCategories.forEach((category) => {
    const custom = definitions.find((definition) => definition.name === category || definition.aliases.includes(category))
    const path = custom ? (custom.parentId ? `${custom.parentId}/${custom.name}` : custom.name) : (knownPaths[category] ?? `未分组/${category}`)
    ensurePath(path, category)
  })

  const finalize = (node: CategoryNode): CategoryNode => {
    node.children.forEach(finalize)
    node.categoryKeys = [...new Set([...node.categoryKeys, ...node.children.flatMap((child) => child.categoryKeys)])]
    node.assetCount = assets.filter((asset) => node.categoryKeys.includes(asset.category)).length
    node.children.sort((a, b) => b.assetCount - a.assetCount || a.name.localeCompare(b.name, 'zh-CN'))
    return node
  }
  roots.forEach(finalize)
  return roots.sort((a, b) => b.assetCount - a.assetCount || a.name.localeCompare(b.name, 'zh-CN'))
}

export function firstCategoryWithAssets(nodes: CategoryNode[]): CategoryNode | null {
  for (const node of nodes) {
    if (!node.children.length && node.assetCount > 0) return node
    const child = firstCategoryWithAssets(node.children)
    if (child) return child
  }
  return null
}

export function filterAssetsByCategory(assets: PromptAsset[], node: CategoryNode | null): PromptAsset[] {
  if (!node) return assets
  return assets.filter((asset) => node.categoryKeys.includes(asset.category))
}
