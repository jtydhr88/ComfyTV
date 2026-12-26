import { computed, onMounted, ref } from 'vue'

import type { Asset } from '@/api/schemas'
import type { LGraphNode } from '@/lib/comfyApp'
import { importAssetFiles } from '@/composables/sidebar/assetImport'
import { toastLoaderUploadFailed, useLoaderFileDrop } from '@/composables/stages/useLoaderFileDrop'
import { type AssetCategoryFilter, useAssetStore } from '@/stores/assetStore'
import { useStageStore, type StageState } from '@/stores/stageStore'
import { bindWidgetCallback, getWidget, readWidgetStr, writeWidget } from '@/utils/widget'
import { mediaSrc } from '@/utils/mediaSrc'

export type LoaderMediaType = 'image' | 'video' | 'audio' | 'model' | 'text'

export function loaderMediaTypeOf(kind: string): LoaderMediaType {
  return kind === 'video' ? 'video'
    : kind === 'audio' ? 'audio'
    : kind === 'model' ? 'model'
    : kind === 'text' ? 'text'
    : 'image'
}

export function parseCategoryFilter(raw: string): AssetCategoryFilter {
  if (raw === 'all' || raw === 'none') return raw
  const n = Number(raw)
  return Number.isFinite(n) && n > 0 ? n : 'all'
}

export function assetTooltipOf(asset: Asset): string {
  const dims = asset.width && asset.height ? ` · ${asset.width}×${asset.height}` : ''
  return `${asset.name || '—'}${dims}`
}

export function useAssetLoaderCard(node: LGraphNode, getState: () => StageState) {
  const store = useAssetStore()
  const stageStore = useStageStore()

  const mediaType = computed<LoaderMediaType>(() => loaderMediaTypeOf(getState().kind))

  const activeFilter = ref<AssetCategoryFilter>('all')
  const selectedId = ref<number | null>(null)

  const visibleAssets = computed(() =>
    store.listByCategory(activeFilter.value).filter(a => a.media_type === mediaType.value))

  function mediaCount(filter: AssetCategoryFilter): number {
    return store.listByCategory(filter).filter(a => a.media_type === mediaType.value).length
  }

  const selectedAsset = computed(() =>
    selectedId.value != null ? store.byId(selectedId.value) ?? null : null)

  function setFilter(f: AssetCategoryFilter): void {
    activeFilter.value = f
    writeWidget(node, 'category', String(f))
  }

  function setOutputFromUrl(url: string): void {
    if (mediaType.value !== 'text') {
      stageStore.setOutputSlot(getState(), 0, url)
      return
    }
    void fetch(mediaSrc(url))
      .then(r => (r.ok ? r.text() : ''))
      .catch(() => '')
      .then(txt => stageStore.setOutputSlot(getState(), 0, txt))
  }

  function selectAsset(asset: Asset): void {
    selectedId.value = asset.id
    writeWidget(node, 'asset_url', asset.payload_url)
    writeWidget(node, 'asset_id', asset.id)
    setOutputFromUrl(asset.payload_url)
  }

  function clearAsset(): void {
    selectedId.value = null
    writeWidget(node, 'asset_url', '')
    writeWidget(node, 'asset_id', 0)
    stageStore.setOutputSlot(getState(), 0, null)
  }

  function toggleAsset(asset: Asset): void {
    if (selectedId.value === asset.id) clearAsset()
    else selectAsset(asset)
  }

  async function loadAsset(id: number): Promise<Asset | undefined> {
    await store.hydrate()
    if (!store.byId(id)) await store.refresh()
    return store.byId(id)
  }

  async function selectAssetId(id: number): Promise<boolean> {
    if (!Number.isFinite(id) || id <= 0) return false
    if (id === selectedId.value) return true
    const match = await loadAsset(id)
    if (!match || match.media_type !== mediaType.value) return false
    selectAsset(match)
    return true
  }

  bindWidgetCallback(node, 'asset_id', (v) => {
    const id = Number(v)
    if (!Number.isFinite(id) || id <= 0 || id === selectedId.value) return
    void selectAssetId(id)
  })

  function selectRelative(dir: -1 | 1): Asset | null {
    const list = visibleAssets.value
    if (!list.length) return null
    const idx = list.findIndex(a => a.id === selectedId.value)
    const next = idx < 0 ? (dir > 0 ? 0 : list.length - 1) : idx + dir
    if (next < 0 || next >= list.length || next === idx) return null
    selectAsset(list[next])
    return list[next]
  }

  async function importFiles(files: File[]): Promise<void> {
    try {
      const created = await importAssetFiles(files, {
        categoryIds: typeof activeFilter.value === 'number' ? [activeFilter.value] : [],
      })
      const last = created[created.length - 1]
      if (last) selectAsset(last)
    } catch (e) {
      console.error('[ComfyTV/asset-loader] import failed', e)
      toastLoaderUploadFailed(e)
    }
  }

  const fileDrop = useLoaderFileDrop({
    kind: () => mediaType.value,
    onAsset: selectAsset,
    onFiles: importFiles,
  })

  onMounted(async () => {
    store.ensureHydrated()
    store.installWebSocketSync()
    await store.hydrate()

    activeFilter.value = parseCategoryFilter(readWidgetStr(node, 'category', 'all'))

    const savedId = Number(getWidget(node, 'asset_id')?.value)
    const savedUrl = readWidgetStr(node, 'asset_url', '')
    const match = Number.isFinite(savedId) && savedId > 0
      ? store.byId(savedId) ?? await loadAsset(savedId)
      : (savedUrl ? store.byPayloadUrl(savedUrl) : undefined)

    if (match) {
      selectedId.value = match.id
      if (match.payload_url !== savedUrl) writeWidget(node, 'asset_url', match.payload_url)
      setOutputFromUrl(match.payload_url)
    } else if (savedUrl) {
      setOutputFromUrl(savedUrl)
    }
  })

  return {
    store,
    mediaType,
    activeFilter,
    selectedId,
    visibleAssets,
    mediaCount,
    selectedAsset,
    setFilter,
    selectAsset,
    clearAsset,
    toggleAsset,
    selectAssetId,
    selectRelative,
    importFiles,
    fileDrop,
  }
}
