import { beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'

const store = {
  categories: [{ id: 1, name: 'people' }, { id: 2, name: 'bg' }],
  assets: [] as any[],
  byId: vi.fn(),
  listByCategory: vi.fn(() => []),
  ensureHydrated: vi.fn(),
  installWebSocketSync: vi.fn(),
  refresh: vi.fn(async () => {}),
  createCategory: vi.fn(async () => ({ id: 3, name: 'new' })),
  renameCategory: vi.fn(),
  removeCategory: vi.fn(async () => true),
  rename: vi.fn(),
  remove: vi.fn(),
  addTag: vi.fn(),
  removeTag: vi.fn(),
  bulkUpdateTags: vi.fn(async () => []),
  bulkRemove: vi.fn(async () => []),
  create: vi.fn(async () => ({ id: 1 })),
}

const adoptAssetsMock = vi.fn(async () => ({ ok: true, adopted: 0, dir: 'D:/in/comfytv-media' }))
const proxyEnsureMock = vi.fn(async () => ({ status: 'pending', pct: 0 }))
vi.mock('@/api', () => ({
  adoptAssets: () => adoptAssetsMock(),
  proxyEnsure: (...a: unknown[]) => (proxyEnsureMock as any)(...a),
}))

const sendToEagleMock = vi.fn()
vi.mock('@/api/eagle', () => ({
  sendToEagle: (...a: unknown[]) => sendToEagleMock(...a),
}))
const toastAdd = vi.fn()
vi.mock('@/lib/comfyApp', () => ({
  app: { extensionManager: { toast: { add: (...a: unknown[]) => toastAdd(...a) } } },
}))

vi.mock('@/stores/assetStore', () => ({ useAssetStore: () => store }))
vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: (k: string) => k }) }))
vi.mock('@/utils/uploadCanvas', () => ({
  uploadBlobNamed: vi.fn(async (_f: File, o: any) => ({ url: `/up/${o.filename}` })),
}))
vi.mock('@/composables/dialog/useTextInputDialog', () => ({
  askText: vi.fn(async () => null),
}))
vi.mock('@/composables/dialog/useConfirmDialog', () => ({
  askConfirm: vi.fn(async () => false),
}))
vi.mock('@/composables/stages/assetLoaderNode', () => ({
  createAssetLoaderNode: vi.fn(),
  canvasCenter: vi.fn(() => [0, 0]),
}))

import { uploadBlobNamed } from '@/utils/uploadCanvas'
import { askText } from '@/composables/dialog/useTextInputDialog'
import { askConfirm } from '@/composables/dialog/useConfirmDialog'
import { createAssetLoaderNode } from '@/composables/stages/assetLoaderNode'
import { useLightbox } from '@/composables/useLightbox'

import { useAssetsPanel } from './useAssetsPanel'

function dragEvent(data?: string, files: File[] = [], types: string[] = []): DragEvent {
  return {
    dataTransfer: {
      getData: () => data ?? '',
      setData: vi.fn(),
      files,
      types,
    },
  } as any
}

beforeEach(() => {
  vi.clearAllMocks()
  store.byId.mockReturnValue({ id: 5, category_ids: [1] })
  store.listByCategory.mockReturnValue([])
  useLightbox().close()
})

describe('useAssetsPanel', () => {
  it('hydrates + installs ws sync when the tab becomes active', () => {
    useAssetsPanel(() => true)
    expect(store.ensureHydrated).toHaveBeenCalled()
    expect(store.installWebSocketSync).toHaveBeenCalled()
    expect(adoptAssetsMock).toHaveBeenCalled()
  })

  it('auto-scans the media folder only on the first activation', async () => {
    const active = ref(true)
    useAssetsPanel(() => active.value)
    expect(adoptAssetsMock).toHaveBeenCalledTimes(1)
    active.value = false
    await nextTick()
    active.value = true
    await nextTick()
    expect(adoptAssetsMock).toHaveBeenCalledTimes(1)
    expect(store.ensureHydrated).toHaveBeenCalledTimes(2)
  })

  it('scans the media folder and refreshes only when something was adopted', async () => {
    const panel = useAssetsPanel(() => false)
    adoptAssetsMock.mockResolvedValueOnce({ ok: true, adopted: 0, dir: 'D:/in/comfytv-media' })
    await panel.scanMediaFolder()
    expect(panel.mediaDir.value).toBe('D:/in/comfytv-media')
    expect(store.refresh).not.toHaveBeenCalled()

    adoptAssetsMock.mockResolvedValueOnce({ ok: true, adopted: 3, dir: 'D:/in/comfytv-media' })
    await panel.scanMediaFolder()
    expect(store.refresh).toHaveBeenCalledTimes(1)
  })

  it('survives a failing scan', async () => {
    const panel = useAssetsPanel(() => false)
    adoptAssetsMock.mockRejectedValueOnce(new Error('offline'))
    await panel.scanMediaFolder()
    expect(panel.scanning.value).toBe(false)
  })

  it('does not hydrate while inactive', () => {
    useAssetsPanel(() => false)
    expect(store.ensureHydrated).not.toHaveBeenCalled()
  })

  it('visibleAssets follows the active filter', () => {
    const p = useAssetsPanel(() => false)
    p.activeFilter.value = 2
    void p.visibleAssets.value
    expect(store.listByCategory).toHaveBeenLastCalledWith(2)
  })

  it('mediaFilter narrows visibleAssets and mediaCount reports per type', () => {
    store.listByCategory.mockReturnValue([
      { id: 1, media_type: 'image' },
      { id: 2, media_type: 'video' },
      { id: 3, media_type: 'audio' },
      { id: 4, media_type: 'image' },
    ] as any)
    const p = useAssetsPanel(() => false)
    expect(p.visibleAssets.value.map((a: any) => a.id)).toEqual([1, 2, 3, 4])
    expect(p.mediaCount('all')).toBe(4)
    expect(p.mediaCount('image')).toBe(2)
    expect(p.mediaCount('video')).toBe(1)
    expect(p.mediaCount('audio')).toBe(1)
    p.mediaFilter.value = 'video'
    expect(p.visibleAssets.value.map((a: any) => a.id)).toEqual([2])
  })

  it('onChipDrop tags the dragged asset onto the category', () => {
    const p = useAssetsPanel(() => false)
    p.onChipDrop(2, dragEvent('7'))
    expect(store.addTag).toHaveBeenCalledWith(7, 2)
  })

  it('onChipDrop with several ids goes through the bulk endpoint', () => {
    const p = useAssetsPanel(() => false)
    p.onChipDrop(2, dragEvent('7,8'))
    expect(store.addTag).not.toHaveBeenCalled()
    expect(store.bulkUpdateTags).toHaveBeenCalledWith([7, 8], { add: [2] })
  })

  it('onAssetDragStart carries the whole selection when the card is selected', () => {
    store.assets = [{ id: 7 }, { id: 8 }, { id: 9 }]
    const p = useAssetsPanel(() => false)
    p.selection.enterSelectMode()
    p.selection.toggleSelected(7)
    p.selection.toggleSelected(9)
    const dt = { setData: vi.fn(), effectAllowed: '' }
    p.onAssetDragStart({ id: 7 } as any, { dataTransfer: dt } as any)
    expect(dt.setData).toHaveBeenCalledWith(ASSET_MIME, '7,9')
    p.onAssetDragStart({ id: 8 } as any, { dataTransfer: dt } as any)
    expect(dt.setData).toHaveBeenLastCalledWith(ASSET_MIME, '8')
    store.assets = []
  })

  it('openSelectionTagEditor targets every selected asset', () => {
    store.assets = [{ id: 7, category_ids: [1] }, { id: 8, category_ids: [] }]
    store.byId.mockImplementation((id: number) => store.assets.find(a => a.id === id))
    const p = useAssetsPanel(() => false)
    p.selection.enterSelectMode()
    p.selection.toggleSelected(7)
    p.selection.toggleSelected(8)
    const target = { getBoundingClientRect: () => ({ right: 300, bottom: 40 }) }
    p.openSelectionTagEditor({ currentTarget: target } as any)
    expect(p.tagEditor.value?.assetIds).toEqual([7, 8])
    expect(p.editorTagState(1)).toBe('some')
    p.toggleTag(1)
    expect(store.bulkUpdateTags).toHaveBeenCalledWith([7, 8], { add: [1] })
    store.assets = []
  })

  it('onChipDrop ignores a drop with no asset payload', () => {
    const p = useAssetsPanel(() => false)
    p.onChipDrop(2, dragEvent(''))
    expect(store.addTag).not.toHaveBeenCalled()
  })

  const ASSET_MIME = 'application/x-comfytv-asset-id'

  it('shows the add overlay for external files but not for a dragged in-library image', () => {
    const p = useAssetsPanel(() => false)
    p.onDragEnter(dragEvent(undefined, [], ['Files']))
    expect(p.fileDragDepth.value).toBe(1)
    p.onDragEnter(dragEvent(undefined, [], ['Files', ASSET_MIME]))
    expect(p.fileDragDepth.value).toBe(1)
  })

  it('onDrop does not re-add an image already in the library (no duplicate)', async () => {
    const file = new File(['x'], 'pic.png', { type: 'image/png' })
    const p = useAssetsPanel(() => false)
    p.onDrop(dragEvent(undefined, [file], ['Files', ASSET_MIME]))
    await Promise.resolve()
    expect(store.create).not.toHaveBeenCalled()
  })

  it('searchQuery narrows visibleAssets by name', () => {
    store.listByCategory.mockReturnValue([
      { id: 1, media_type: 'image', name: 'Hero portrait' },
      { id: 2, media_type: 'image', name: 'Background' },
    ] as any)
    const p = useAssetsPanel(() => false)
    p.searchQuery.value = 'hero'
    expect(p.visibleAssets.value.map((a: any) => a.id)).toEqual([1])
    p.searchQuery.value = ''
    expect(p.visibleAssets.value.length).toBe(2)
  })

  it('openAssetMenu resolves the asset; menuEditTags hands off to the tag editor', () => {
    const p = useAssetsPanel(() => false)
    p.openAssetMenu({ id: 5 } as any, { clientX: 100, clientY: 40 } as any, 'pointer')
    expect(p.assetMenu.value?.assetId).toBe(5)
    p.menuEditTags()
    expect(p.assetMenu.value).toBeNull()
    expect(p.tagEditor.value?.assetIds).toEqual([5])
    expect(p.editorTagState(1)).toBe('all')
    expect(p.editorTagState(2)).toBe('none')
    p.toggleTag(1)
    expect(store.removeTag).toHaveBeenCalledWith(5, 1)
    p.toggleTag(2)
    expect(store.addTag).toHaveBeenCalledWith(5, 2)
  })

  it('a queued Eagle send toasts as info, a sent one as success', async () => {
    store.byId.mockReturnValue({ id: 5, name: 'ref', payload_url: '/view?filename=ref.png' })
    const p = useAssetsPanel(() => false)
    sendToEagleMock.mockResolvedValueOnce({ ok: true, sent: false, queued: true, pending_count: 1 })
    p.openAssetMenu({ id: 5 } as any, { clientX: 1, clientY: 1 } as any, 'pointer')
    p.menuSendToEagle()
    await vi.waitFor(() => expect(toastAdd).toHaveBeenCalledTimes(1))
    expect(toastAdd).toHaveBeenLastCalledWith(expect.objectContaining({
      severity: 'info', summary: 'eagle.send.queued' }))

    sendToEagleMock.mockResolvedValueOnce({ ok: true, sent: true, pending_count: 0 })
    p.openAssetMenu({ id: 5 } as any, { clientX: 1, clientY: 1 } as any, 'pointer')
    p.menuSendToEagle()
    await vi.waitFor(() => expect(toastAdd).toHaveBeenCalledTimes(2))
    expect(toastAdd).toHaveBeenLastCalledWith(expect.objectContaining({ severity: 'success' }))
  })

  it('menuDeleteAsset closes the menu and asks for confirmation', async () => {
    vi.mocked(askConfirm).mockResolvedValueOnce(true)
    const p = useAssetsPanel(() => false)
    p.openAssetMenu({ id: 5 } as any, { clientX: 10, clientY: 10 } as any, 'pointer')
    p.menuDeleteAsset()
    expect(p.assetMenu.value).toBeNull()
    await Promise.resolve()
    expect(askConfirm).toHaveBeenCalled()
  })

  it('catName resolves the category label with a fallback', () => {
    const p = useAssetsPanel(() => false)
    expect(p.catName(1)).toBe('people')
    expect(p.catName(99)).toBe('#99')
  })

  it('onCreateCategory prompts then creates and selects it', async () => {
    vi.mocked(askText).mockResolvedValueOnce('characters')
    const p = useAssetsPanel(() => false)
    await p.onCreateCategory()
    expect(askText).toHaveBeenCalled()
    expect(store.createCategory).toHaveBeenCalledWith('characters')
  })

  it('onCreateCategory does nothing when the dialog is cancelled', async () => {
    vi.mocked(askText).mockResolvedValueOnce(null)
    const p = useAssetsPanel(() => false)
    await p.onCreateCategory()
    expect(store.createCategory).not.toHaveBeenCalled()
  })

  it('onDeleteCategory does not remove when the confirm is declined', async () => {
    vi.mocked(askConfirm).mockResolvedValueOnce(false)
    const p = useAssetsPanel(() => false)
    await p.onDeleteCategory(1)
    expect(store.removeCategory).not.toHaveBeenCalled()
  })

  it('onDeleteCategory removes when the confirm is accepted', async () => {
    vi.mocked(askConfirm).mockResolvedValueOnce(true)
    const p = useAssetsPanel(() => false)
    await p.onDeleteCategory(1)
    expect(store.removeCategory).toHaveBeenCalledWith(1)
  })

  it('addFiles uploads images and creates assets under the active category', async () => {
    class FakeImg { onload: any; onerror: any; naturalWidth = 2; naturalHeight = 3
      set src(_v: string) { queueMicrotask(() => this.onload?.()) } }
    vi.stubGlobal('Image', FakeImg as any)
    ;(URL as any).createObjectURL = vi.fn(() => 'blob:x')
    ;(URL as any).revokeObjectURL = vi.fn()

    const p = useAssetsPanel(() => false)
    p.activeFilter.value = 2
    const file = new File(['x'], 'pic.png', { type: 'image/png' })
    await p.addFiles([file])
    expect(uploadBlobNamed).toHaveBeenCalled()
    expect(store.create).toHaveBeenCalledWith(expect.objectContaining({
      name: 'pic', payload_url: '/up/pic.png', media_type: 'image', category_ids: [2],
    }))
    vi.unstubAllGlobals()
  })

  it('addFiles uploads video assets with probed dimensions', async () => {
    const spy = vi.spyOn(document, 'createElement').mockImplementation(((tag: string) => {
      if (tag === 'video') {
        return {
          preload: '',
          videoWidth: 640,
          videoHeight: 480,
          set src(_v: string) { queueMicrotask(() => (this as any).onloadedmetadata?.()) },
        } as any
      }
      return {} as any
    }) as any)
    ;(URL as any).createObjectURL = vi.fn(() => 'blob:x')
    ;(URL as any).revokeObjectURL = vi.fn()

    const p = useAssetsPanel(() => false)
    await p.addFiles([new File(['x'], 'clip.mp4', { type: 'video/mp4' })])
    expect(store.create).toHaveBeenCalledWith(expect.objectContaining({
      name: 'clip', media_type: 'video', width: 640, height: 480,
    }))
    spy.mockRestore()
  })

  it('addFiles uploads audio assets without dimensions', async () => {
    const p = useAssetsPanel(() => false)
    await p.addFiles([new File(['x'], 'song.mp3', { type: 'audio/mpeg' })])
    expect(store.create).toHaveBeenCalledWith(expect.objectContaining({
      name: 'song', media_type: 'audio', width: null, height: null,
    }))
  })

  it('addFiles skips files without a supported media type', async () => {
    const p = useAssetsPanel(() => false)
    await p.addFiles([new File(['x'], 'a.bin', { type: '' })])
    expect(store.create).not.toHaveBeenCalled()
  })

  it('addFiles uploads text assets without dimensions', async () => {
    const p = useAssetsPanel(() => false)
    await p.addFiles([new File(['x'], 'notes.txt', { type: 'text/plain' })])
    expect(store.create).toHaveBeenCalledWith(expect.objectContaining({
      name: 'notes', media_type: 'text', width: null, height: null,
    }))
  })

  it('assetTooltip shows the name, with dimensions when present', () => {
    const p = useAssetsPanel(() => false)
    expect(p.assetTooltip({ name: 'hero', width: 2, height: 3 } as any)).toBe('hero · 2×3')
    expect(p.assetTooltip({ name: '' } as any)).toBe('—')
  })

  it('assetMeta returns dims for images and formatted size otherwise', () => {
    const p = useAssetsPanel(() => false)
    expect(p.assetMeta({ media_type: 'image', width: 2, height: 3 } as any)).toBe('2×3')
    expect(p.assetMeta({ media_type: 'video', size_bytes: 500 } as any)).toBe('500 B')
    expect(p.assetMeta({ media_type: 'video', size_bytes: 2048 } as any)).toBe('2.0 KB')
    expect(p.assetMeta({ media_type: 'video', size_bytes: 2 * 1024 ** 2 } as any)).toBe('2.0 MB')
    expect(p.assetMeta({ media_type: 'video', size_bytes: 2 * 1024 ** 3 } as any)).toBe('2.0 GB')
    expect(p.assetMeta({ media_type: 'video' } as any)).toBe('')
  })

  it('openAssetMenu with the element anchor derives coords from the bounding rect', () => {
    const p = useAssetsPanel(() => false)
    const el = { getBoundingClientRect: () => ({ right: 300, bottom: 120 }) }
    p.openAssetMenu({ id: 5 } as any, { currentTarget: el } as any, 'element')
    expect(p.assetMenu.value?.assetId).toBe(5)
    expect(p.assetMenuStyle.value).toHaveProperty('left')
    expect(p.assetMenuStyle.value).toHaveProperty('top')
  })

  it('openAssetMenu defaults to the element anchor', () => {
    const p = useAssetsPanel(() => false)
    const el = { getBoundingClientRect: () => ({ right: 300, bottom: 120 }) }
    p.openAssetMenu({ id: 9 } as any, { currentTarget: el } as any)
    expect(p.assetMenu.value?.assetId).toBe(9)
  })

  it('closeAssetMenu clears the open menu', () => {
    const p = useAssetsPanel(() => false)
    p.openAssetMenu({ id: 5 } as any, { clientX: 10, clientY: 10 } as any, 'pointer')
    expect(p.assetMenu.value).not.toBeNull()
    p.closeAssetMenu()
    expect(p.assetMenu.value).toBeNull()
  })

  it('closeTagEditor clears the tag editor', () => {
    const p = useAssetsPanel(() => false)
    p.openAssetMenu({ id: 5 } as any, { clientX: 10, clientY: 10 } as any, 'pointer')
    p.menuEditTags()
    expect(p.tagEditor.value).not.toBeNull()
    expect(p.tagEditorStyle.value).toHaveProperty('left')
    p.closeTagEditor()
    expect(p.tagEditor.value).toBeNull()
    expect(p.tagEditorStyle.value).toEqual({})
  })

  it('toggleTag is a no-op when no editor asset is resolved', () => {
    const p = useAssetsPanel(() => false)
    p.toggleTag(1)
    expect(store.addTag).not.toHaveBeenCalled()
    expect(store.removeTag).not.toHaveBeenCalled()
  })

  it('menuEditTags returns early when no menu is open', () => {
    const p = useAssetsPanel(() => false)
    p.menuEditTags()
    expect(p.tagEditor.value).toBeNull()
  })

  it('menuLoadNode closes the menu and spawns a loader node', () => {
    const p = useAssetsPanel(() => false)
    p.openAssetMenu({ id: 5 } as any, { clientX: 10, clientY: 10 } as any, 'pointer')
    p.menuLoadNode()
    expect(p.assetMenu.value).toBeNull()
    expect(createAssetLoaderNode).toHaveBeenCalled()
  })

  it('menuRenameAsset closes the menu and prompts for a new name', async () => {
    const p = useAssetsPanel(() => false)
    p.openAssetMenu({ id: 5 } as any, { clientX: 10, clientY: 10 } as any, 'pointer')
    p.menuRenameAsset()
    expect(p.assetMenu.value).toBeNull()
    await Promise.resolve()
    expect(askText).toHaveBeenCalled()
  })

  it('viewFullAsset opens the lightbox over visible images at the clicked index', () => {
    store.listByCategory.mockReturnValue([
      { id: 1, media_type: 'image', name: 'a', payload_url: '/a.png' },
      { id: 2, media_type: 'video', name: 'v', payload_url: '/v.mp4' },
      { id: 3, media_type: 'image', name: 'b', payload_url: '/b.png' },
    ] as any)
    const p = useAssetsPanel(() => false)
    p.viewFullAsset({ id: 3, media_type: 'image' } as any)
    const lb = useLightbox()
    expect(lb.count.value).toBe(2)
    expect(lb.index.value).toBe(1)
    expect(lb.current.value?.url).toBe('/b.png')
    expect(lb.current.value?.label).toBe('b')
  })

  it('viewFullAsset is a no-op for a non-image asset', () => {
    store.listByCategory.mockReturnValue([
      { id: 1, media_type: 'image', name: 'a', payload_url: '/a.png' },
      { id: 2, media_type: 'video', name: 'v', payload_url: '/v.mp4' },
    ] as any)
    const p = useAssetsPanel(() => false)
    p.viewFullAsset({ id: 2, media_type: 'video' } as any)
    expect(useLightbox().count.value).toBe(0)
  })

  it('viewFullAsset is a no-op when the asset is not in the visible list', () => {
    store.listByCategory.mockReturnValue([
      { id: 1, media_type: 'image', name: 'a', payload_url: '/a.png' },
    ] as any)
    const p = useAssetsPanel(() => false)
    p.viewFullAsset({ id: 99, media_type: 'image' } as any)
    expect(useLightbox().count.value).toBe(0)
  })

  it('menuViewFull routes the current menu asset through the lightbox', () => {
    store.listByCategory.mockReturnValue([
      { id: 1, media_type: 'image', name: 'a', payload_url: '/a.png' },
      { id: 3, media_type: 'image', name: 'b', payload_url: '/b.png' },
    ] as any)
    store.byId.mockReturnValue({ id: 3, media_type: 'image', name: 'b', payload_url: '/b.png' })
    const p = useAssetsPanel(() => false)
    p.openAssetMenu({ id: 3 } as any, { clientX: 5, clientY: 5 } as any, 'pointer')
    p.menuViewFull()
    expect(p.assetMenu.value).toBeNull()
    const lb = useLightbox()
    expect(lb.count.value).toBe(2)
    expect(lb.index.value).toBe(1)
  })

  it('onPickFiles reads and resets the input, forwarding files to addFiles', () => {
    const p = useAssetsPanel(() => false)
    const input = { files: [new File(['x'], 'a.txt', { type: 'text/plain' })], value: 'C:\\fakepath\\a.txt' }
    p.onPickFiles({ target: input } as any)
    expect(input.value).toBe('')
  })

  it('addFiles records an error when the upload throws', async () => {
    vi.mocked(uploadBlobNamed).mockRejectedValueOnce(new Error('boom'))
    const p = useAssetsPanel(() => false)
    await p.addFiles([new File(['x'], 'song.mp3', { type: 'audio/mpeg' })])
    expect(p.uploadError.value).toBe('assets.uploadFailed')
    expect(p.uploading.value).toBe(false)
  })

  it('addFiles stores null dimensions when image probing fails', async () => {
    class FakeImgErr {
      onload: any
      onerror: any
      naturalWidth = 0
      naturalHeight = 0
      set src(_v: string) { queueMicrotask(() => this.onerror?.()) }
    }
    vi.stubGlobal('Image', FakeImgErr as any)
    ;(URL as any).createObjectURL = vi.fn(() => 'blob:x')
    ;(URL as any).revokeObjectURL = vi.fn()

    const p = useAssetsPanel(() => false)
    await p.addFiles([new File(['x'], 'pic.png', { type: 'image/png' })])
    expect(store.create).toHaveBeenCalledWith(expect.objectContaining({
      media_type: 'image', width: null, height: null,
    }))
    vi.unstubAllGlobals()
  })

  it('addFiles stores null dimensions when video probing fails', async () => {
    const spy = vi.spyOn(document, 'createElement').mockImplementation(((tag: string) => {
      if (tag === 'video') {
        return {
          preload: '',
          set src(_v: string) { queueMicrotask(() => (this as any).onerror?.()) },
        } as any
      }
      return {} as any
    }) as any)
    ;(URL as any).createObjectURL = vi.fn(() => 'blob:x')
    ;(URL as any).revokeObjectURL = vi.fn()

    const p = useAssetsPanel(() => false)
    await p.addFiles([new File(['x'], 'clip.mp4', { type: 'video/mp4' })])
    expect(store.create).toHaveBeenCalledWith(expect.objectContaining({
      media_type: 'video', width: null, height: null,
    }))
    spy.mockRestore()
  })

  it('onRenameCategory renames when a new name is given', async () => {
    vi.mocked(askText).mockResolvedValueOnce('landscapes')
    const p = useAssetsPanel(() => false)
    await p.onRenameCategory(1, 'old')
    expect(store.renameCategory).toHaveBeenCalledWith(1, 'landscapes')
  })

  it('onRenameCategory does nothing when unchanged or cancelled', async () => {
    vi.mocked(askText).mockResolvedValueOnce('same')
    const p = useAssetsPanel(() => false)
    await p.onRenameCategory(1, 'same')
    expect(store.renameCategory).not.toHaveBeenCalled()
  })

  it('onDeleteCategory resets the active filter when the removed category was active', async () => {
    vi.mocked(askConfirm).mockResolvedValueOnce(true)
    const p = useAssetsPanel(() => false)
    p.activeFilter.value = 1
    await p.onDeleteCategory(1)
    expect(store.removeCategory).toHaveBeenCalledWith(1)
    expect(p.activeFilter.value).toBe('all')
  })

  it('onRenameAsset renames when a new name is provided', async () => {
    vi.mocked(askText).mockResolvedValueOnce('newname')
    const p = useAssetsPanel(() => false)
    await p.onRenameAsset({ id: 5, name: 'old' } as any)
    expect(store.rename).toHaveBeenCalledWith(5, 'newname')
  })

  it('onRenameAsset does nothing when unchanged', async () => {
    vi.mocked(askText).mockResolvedValueOnce('old')
    const p = useAssetsPanel(() => false)
    await p.onRenameAsset({ id: 5, name: 'old' } as any)
    expect(store.rename).not.toHaveBeenCalled()
  })

  it('onDeleteAsset removes when the confirm is accepted', async () => {
    vi.mocked(askConfirm).mockResolvedValueOnce(true)
    const p = useAssetsPanel(() => false)
    await p.onDeleteAsset({ id: 5 } as any)
    expect(store.remove).toHaveBeenCalledWith(5)
  })

  it('onAssetDragStart sets the asset id on the drag payload', () => {
    const p = useAssetsPanel(() => false)
    const dt = { setData: vi.fn(), effectAllowed: '' }
    p.onAssetDragStart({ id: 7 } as any, { dataTransfer: dt } as any)
    expect(dt.setData).toHaveBeenCalledWith(ASSET_MIME, '7')
    expect(dt.effectAllowed).toBe('copy')
  })

  it('onAssetDragStart is a no-op without a dataTransfer', () => {
    const p = useAssetsPanel(() => false)
    expect(() => p.onAssetDragStart({ id: 7 } as any, {} as any)).not.toThrow()
  })

  it('onChipDrop ignores a non-numeric asset payload', () => {
    const p = useAssetsPanel(() => false)
    p.onChipDrop(2, dragEvent('not-a-number'))
    expect(store.addTag).not.toHaveBeenCalled()
  })

  it('onDragLeave decrements the file drag depth for external files', () => {
    const p = useAssetsPanel(() => false)
    p.onDragEnter(dragEvent(undefined, [], ['Files']))
    expect(p.fileDragDepth.value).toBe(1)
    p.onDragLeave(dragEvent(undefined, [], ['Files']))
    expect(p.fileDragDepth.value).toBe(0)
    p.onDragLeave(dragEvent(undefined, [], ['Files']))
    expect(p.fileDragDepth.value).toBe(0)
  })

  it('onDrop of external files resets the depth and forwards them', () => {
    const p = useAssetsPanel(() => false)
    p.onDragEnter(dragEvent(undefined, [], ['Files']))
    const file = new File(['x'], 'a.txt', { type: 'text/plain' })
    p.onDrop(dragEvent(undefined, [file], ['Files']))
    expect(p.fileDragDepth.value).toBe(0)
  })

  it('emptyText distinguishes search, category and global emptiness', () => {
    const p = useAssetsPanel(() => false)
    expect(p.emptyText.value).toBe('assets.empty')
    p.activeFilter.value = 2
    expect(p.emptyText.value).toBe('assets.emptyCategory')
    p.activeFilter.value = 'all'
    p.mediaFilter.value = 'video'
    expect(p.emptyText.value).toBe('assets.emptyCategory')
    p.searchQuery.value = 'hero'
    expect(p.emptyText.value).toBe('assets.noResults')
  })

  it('openSettingsMenu anchors below the trigger and clamps to the viewport', () => {
    const p = useAssetsPanel(() => false)
    p.openSettingsMenu({
      currentTarget: {
        getBoundingClientRect: () => ({ right: 500, bottom: 40 }),
      },
    } as any)
    expect(p.settingsMenu.value).toEqual({ x: 324, y: 44 })
    p.openSettingsMenu({
      currentTarget: {
        getBoundingClientRect: () => ({ right: 20, bottom: 40 }),
      },
    } as any)
    expect(p.settingsMenu.value!.x).toBe(8)
    p.closeSettingsMenu()
    expect(p.settingsMenu.value).toBeNull()
  })

  it('setViewMode persists the mode and closes the settings menu', () => {
    const p = useAssetsPanel(() => false)
    p.openSettingsMenu({
      currentTarget: {
        getBoundingClientRect: () => ({ right: 500, bottom: 40 }),
      },
    } as any)
    p.setViewMode('list')
    expect(p.viewMode.value).toBe('list')
    expect(p.settingsMenu.value).toBeNull()
    p.setViewMode('grid')
    expect(p.viewMode.value).toBe('grid')
  })
})
