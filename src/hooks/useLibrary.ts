import { useCallback, useEffect, useState } from 'react'
import type { CategoryDefinition, ImageTypeDefinition, PromptAsset } from '@/types/image'

async function json<T>(response: Response): Promise<T> {
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(payload.error || '本地资产服务操作失败')
  return payload as T
}

export function useLibrary() {
  const [assets, setAssets] = useState<PromptAsset[]>([])
  const [imageTypes, setImageTypes] = useState<ImageTypeDefinition[]>([])
  const [categories, setCategories] = useState<CategoryDefinition[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const response = await fetch('/api/library')
      const payload = await json<{ prompts: PromptAsset[]; imageTypes: ImageTypeDefinition[]; categories: CategoryDefinition[] }>(response)
      setAssets(payload.prompts); setImageTypes(payload.imageTypes); setCategories(payload.categories ?? [])
    } catch (reason) { setError(reason instanceof Error ? reason.message : '读取提示词库失败') } finally { setLoading(false) }
  }, [])
  useEffect(() => { void refresh() }, [refresh])

  const createAsset = useCallback(async (input: Partial<PromptAsset>) => {
    const response = await fetch('/api/library', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) })
    const asset = await json<PromptAsset>(response); setAssets((current) => [asset, ...current]); return asset
  }, [])
  const updateAsset = useCallback(async (id: string, patch: Partial<PromptAsset>) => {
    const response = await fetch(`/api/library/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch) })
    const asset = await json<PromptAsset>(response); setAssets((current) => current.map((item) => item.id === id ? asset : item)); return asset
  }, [])
  const deleteAsset = useCallback(async (id: string) => {
    const response = await fetch(`/api/library/${id}`, { method: 'DELETE' }); if (!response.ok) await json(response)
    setAssets((current) => current.filter((item) => item.id !== id))
  }, [])
  const addImageType = useCallback(async (input: Partial<ImageTypeDefinition>) => {
    const response = await fetch('/api/image-types', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) })
    const type = await json<ImageTypeDefinition>(response); setImageTypes((current) => [...current, type]); return type
  }, [])
  const addCategory = useCallback(async (input: Partial<CategoryDefinition>) => {
    const response = await fetch('/api/categories', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) })
    const category = await json<CategoryDefinition>(response); setCategories((current) => [...current, category]); return category
  }, [])

  return { assets, imageTypes, categories, loading, error, setError, refresh, createAsset, updateAsset, deleteAsset, addImageType, addCategory }
}
