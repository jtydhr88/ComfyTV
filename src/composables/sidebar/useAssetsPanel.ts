import { useStorage } from '@vueuse/core'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

import { adoptAssets } from '@/api'
import { sendToEagle } from '@/api/eagle'
import type { Asset } from '@/api/schemas'
import { app } from '@/lib/comfyApp'
import { requestProxyBuild } from '@/composables/widgets/useProxiedVideoUrl'
import { type LightboxItem, openLightbox } from '@/composables/useLightbox'
import { ASSET_DRAG_MIME, parseAssetDragIds } from '@/composables/sidebar/assetCanvasDrop'
import { importAssetFiles } from '@/composables/sidebar/assetImport'
import { useAssetSelection } from '@/composables/sidebar/useAssetSelection'
import { TAG_EDITOR_WIDTH, useAssetTagEditor } from '@/composables/sidebar/useAssetTagEditor'
import { canvasCenter, createAssetLoaderNode } from '@/composables/stages/assetLoaderNode'
import { askConfirm } from '@/composables/dialog/useConfirmDialog'
import { askText } from '@/composables/dialog/useTextInputDialog'
import { type AssetCategoryFilter, useAssetStore } from '@/stores/assetStore'
import { type AssetMediaType, mediaTypeOf } from '@/utils/mediaFileTypes'
import { formatBytes } from '@/utils/mediaFormat'

export type AssetMediaFilter = 'all' | AssetMediaType
export type AssetViewMode = 'grid' | 'list'

export const ASSET_MEDIA_FILTERS: AssetMediaFilter[] = ['all', 'image', 'video', 'audio', 'model', 'text']

export { MODEL_FILE_EXTENSIONS } from '@/widgets/three/modelFormats'

const ASSET_MENU_WIDTH = 192
const SETTINGS_MENU_WIDTH = 176

export function useAssetsPanel(isActive: () => boolean | undefined) {
  const { t } = useI18n()
  const store = useAssetStore()

  const activeFilter = ref<AssetCategoryFilter>('all')
  const mediaFilter = ref<AssetMediaFilter>('all')
  const viewMode = useStorage<AssetViewMode>('comfytv:assets:view-mode', 'grid')
  const searchQuery = ref('')

  const uploading = ref(false)
  const uploadDone = ref(0)
  const uploadTotal = ref(0)
  const uploadError = ref<string | null>(null)

  const fileDragDepth = ref(0)

  const categoryAssets = computed(() => store.listByCategory(activeFilter.value))
  const visibleAssets = computed(() => {
    let rows = mediaFilter.value === 'all'
      ? categoryAssets.value
      : categoryAssets.value.filter(a => a.media_type === mediaFilter.value)
    const q = searchQuery.value.trim().toLowerCase()
    if (q) rows = rows.filter(a => a.name.toLowerCase().includes(q))
    return rows
  })

  function mediaCount(type: AssetMediaFilter): number {
    return type === 'all'
      ? categoryAssets.value.length
      : categoryAssets.value.filter(a => a.media_type === type).length
  }
  const uploadCategoryIds = computed<number[]>(() =>
    typeof activeFilter.value === 'number' ? [activeFilter.value] : [],
  )

  const selection = useAssetSelection(visibleAssets)
  const tagEditorApi = useAssetTagEditor()
  const { openTagEditor } = tagEditorApi

  function catName(id: number): string {
    return store.categories.find(c => c.id === id)?.name ?? `#${id}`
  }

  function openSelectionTagEditor(e: MouseEvent) {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
    openTagEditor(selection.selectedAssets.value.map(a => a.id), r.right - TAG_EDITOR_WIDTH, r.bottom + 4)
  }

  function assetTooltip(asset: Asset): string {
    const dims = asset.width && asset.height ? ` · ${asset.width}×${asset.height}` : ''
    return `${asset.name || '—'}${dims}`
  }

  function assetMeta(asset: Asset): string {
    if (asset.media_type === 'image' && asset.width && asset.height)
      return `${asset.width}×${asset.height}`
    if (asset.size_bytes) return formatBytes(asset.size_bytes)
    return ''
  }

  const emptyText = computed(() => {
    if (searchQuery.value.trim()) return t('assets.noResults')
    return activeFilter.value === 'all' && mediaFilter.value === 'all'
      ? t('assets.empty')
      : t('assets.emptyCategory')
  })

  const settingsMenu = ref<{ x: number; y: number } | null>(null)

  function openSettingsMenu(e: MouseEvent) {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
    settingsMenu.value = {
      x: Math.max(8, Math.min(r.right - SETTINGS_MENU_WIDTH, window.innerWidth - SETTINGS_MENU_WIDTH - 8)),
      y: r.bottom + 4,
    }
  }

  function closeSettingsMenu() {
    settingsMenu.value = null
  }

  function setViewMode(mode: AssetViewMode) {
    viewMode.value = mode
    settingsMenu.value = null
  }

  const assetMenu = ref<{ assetId: number; x: number; y: number } | null>(null)
  const menuAsset = computed(() =>
    assetMenu.value ? store.byId(assetMenu.value.assetId) ?? null : null,
  )
  const assetMenuStyle = computed(() =>
    assetMenu.value
      ? { left: `${assetMenu.value.x}px`, top: `${assetMenu.value.y}px` }
      : {},
  )

  function openAssetMenu(asset: Asset, e: MouseEvent, anchor: 'pointer' | 'element' = 'element') {
    let x: number
    let y: number
    if (anchor === 'pointer') {
      x = e.clientX
      y = e.clientY
    } else {
      const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
      x = r.right - ASSET_MENU_WIDTH
      y = r.bottom + 4
    }
    x = Math.min(Math.max(8, x), window.innerWidth - ASSET_MENU_WIDTH - 8)
    y = Math.min(Math.max(8, y), window.innerHeight - 176)
    assetMenu.value = { assetId: asset.id, x, y }
  }

  function closeAssetMenu() {
    assetMenu.value = null
  }

  function menuLoadNode() {
    const a = menuAsset.value
    closeAssetMenu()
    if (a) onLoadAssetNode(a)
  }

  function menuEditTags() {
    const m = assetMenu.value
    const a = menuAsset.value
    closeAssetMenu()
    if (!m || !a) return
    openTagEditor([a.id], m.x, m.y)
  }

  function menuRenameAsset() {
    const a = menuAsset.value
    closeAssetMenu()
    if (a) void onRenameAsset(a)
  }

  function menuDeleteAsset() {
    const a = menuAsset.value
    closeAssetMenu()
    if (a) void onDeleteAsset(a)
  }

  function menuMakeProxy() {
    const a = menuAsset.value
    closeAssetMenu()
    if (a?.media_type === 'video') void requestProxyBuild(a.payload_url)
  }

  function toast(severity: string, summary: string, detail = '') {
    ;(app as any)?.extensionManager?.toast?.add?.({ severity, summary, detail, life: 5000 })
  }

  async function onSendToEagle(asset: Asset) {
    try {
      const res = await sendToEagle({ payload_url: asset.payload_url, name: asset.name })
      if (res.sent) toast('success', t('eagle.send.sent', { name: asset.name }))
      else toast('info', t('eagle.send.queued', { n: res.pending_count }))
    } catch (e) {
      toast('error', t('eagle.send.failed'), String(e))
    }
  }

  function menuSendToEagle() {
    const a = menuAsset.value
    closeAssetMenu()
    if (a) void onSendToEagle(a)
  }

  function viewFullAsset(asset: Asset) {
    if (asset.media_type !== 'image') return
    const imgs = visibleAssets.value.filter((a) => a.media_type === 'image')
    const idx = imgs.findIndex((a) => a.id === asset.id)
    if (idx < 0) return
    const items: LightboxItem[] = imgs.map((a) => ({
      url: a.payload_url,
      label: a.name,
    }))
    openLightbox(items, idx)
  }

  function menuViewFull() {
    const a = menuAsset.value
    closeAssetMenu()
    if (a) viewFullAsset(a)
  }

  function onPickFiles(e: Event) {
    const input = e.target as HTMLInputElement
    const files = Array.from(input.files ?? [])
    input.value = ''
    void addFiles(files)
  }

  async function addFiles(files: File[]) {
    const mediaCountTotal = files.filter(f => mediaTypeOf(f) !== null).length
    if (mediaCountTotal === 0 || uploading.value) return
    uploading.value = true
    uploadDone.value = 0
    uploadTotal.value = mediaCountTotal
    uploadError.value = null
    try {
      await importAssetFiles(files, {
        categoryIds: uploadCategoryIds.value,
        onProgress: (done) => { uploadDone.value = done },
      })
    } catch (e) {
      console.warn('[ComfyTV/assets] upload failed', e)
      uploadError.value = t('assets.uploadFailed', { detail: String(e) })
    } finally {
      uploading.value = false
    }
  }

  async function onCreateCategory() {
    const name = (await askText({
      title: t('assets.category.new'),
      label: t('assets.category.newPrompt'),
    }))?.trim()
    if (!name) return
    const cat = await store.createCategory(name)
    if (cat) activeFilter.value = cat.id
  }

  async function onRenameCategory(id: number, current: string) {
    const name = (await askText({
      title: t('assets.category.rename'),
      label: t('assets.category.renamePrompt'),
      initialValue: current,
    }))?.trim()
    if (!name || name === current) return
    void store.renameCategory(id, name)
  }

  async function onDeleteCategory(id: number) {
    const ok = await askConfirm({
      title: t('assets.category.delete'),
      message: t('assets.category.deleteConfirm'),
      danger: true,
    })
    if (!ok) return
    const removed = await store.removeCategory(id)
    if (removed && activeFilter.value === id) activeFilter.value = 'all'
  }

  async function onRenameAsset(asset: Asset) {
    const name = (await askText({
      title: t('assets.card.rename'),
      label: t('assets.card.renamePrompt'),
      initialValue: asset.name,
    }))?.trim()
    if (!name || name === asset.name) return
    void store.rename(asset.id, name)
  }

  async function onDeleteAsset(asset: Asset) {
    const ok = await askConfirm({
      title: t('assets.card.delete'),
      message: t('assets.card.deleteConfirm'),
      danger: true,
    })
    if (!ok) return
    void store.remove(asset.id)
  }

  function onLoadAssetNode(asset: Asset) {
    createAssetLoaderNode(asset, canvasCenter(), { anchor: 'center', select: true })
  }

  function onAssetDragStart(asset: Asset, e: DragEvent) {
    if (!e.dataTransfer) return
    e.dataTransfer.setData(ASSET_DRAG_MIME, selection.dragIds(asset).join(','))
    e.dataTransfer.effectAllowed = 'copy'
  }

  function onChipDrop(categoryId: number, e: DragEvent) {
    const ids = parseAssetDragIds(e.dataTransfer?.getData(ASSET_DRAG_MIME) ?? '')
    if (!ids.length) return
    if (ids.length === 1) void store.addTag(ids[0], categoryId)
    else void store.bulkUpdateTags(ids, { add: [categoryId] })
  }

  function isFileDrag(e: DragEvent): boolean {
    const types = Array.from(e.dataTransfer?.types ?? [])
    return types.includes('Files') && !types.includes(ASSET_DRAG_MIME)
  }

  function onDragEnter(e: DragEvent) {
    if (isFileDrag(e)) fileDragDepth.value += 1
  }

  function onDragLeave(e: DragEvent) {
    if (isFileDrag(e)) fileDragDepth.value = Math.max(0, fileDragDepth.value - 1)
  }

  function onDrop(e: DragEvent) {
    if (isFileDrag(e)) {
      fileDragDepth.value = 0
      void addFiles(Array.from(e.dataTransfer?.files ?? []))
    }
  }

  const mediaDir = ref('')
  const scanning = ref(false)

  async function scanMediaFolder(): Promise<void> {
    if (scanning.value) return
    scanning.value = true
    try {
      const res = await adoptAssets()
      mediaDir.value = res.dir
      if (res.adopted > 0) await store.refresh()
    } catch (e) {
      console.warn('[ComfyTV/assets] media folder scan failed', e)
    } finally {
      scanning.value = false
    }
  }

  function menuScanFolder() {
    settingsMenu.value = null
    void scanMediaFolder()
  }

  let scannedOnce = false
  watch(isActive, (active) => {
    if (!active) return
    store.ensureHydrated()
    store.installWebSocketSync()
    if (!scannedOnce) {
      scannedOnce = true
      void scanMediaFolder()
    }
  }, { immediate: true })

  return {
    store,
    activeFilter,
    mediaFilter,
    mediaCount,
    mediaFilters: ASSET_MEDIA_FILTERS,
    viewMode,
    searchQuery,
    uploading,
    uploadDone,
    uploadTotal,
    uploadError,
    fileDragDepth,
    visibleAssets,
    emptyText,
    settingsMenu,
    openSettingsMenu,
    closeSettingsMenu,
    setViewMode,
    mediaDir,
    scanning,
    scanMediaFolder,
    menuScanFolder,
    ...tagEditorApi,
    selection,
    openSelectionTagEditor,
    catName,
    assetTooltip,
    assetMeta,
    assetMenu,
    assetMenuStyle,
    menuAsset,
    openAssetMenu,
    closeAssetMenu,
    menuLoadNode,
    menuMakeProxy,
    menuSendToEagle,
    menuEditTags,
    menuRenameAsset,
    menuDeleteAsset,
    menuViewFull,
    viewFullAsset,
    onPickFiles,
    addFiles,
    onCreateCategory,
    onRenameCategory,
    onDeleteCategory,
    onRenameAsset,
    onDeleteAsset,
    onLoadAssetNode,
    onAssetDragStart,
    onChipDrop,
    onDragEnter,
    onDragLeave,
    onDrop,
  }
}
