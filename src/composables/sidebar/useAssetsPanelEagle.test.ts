import { beforeEach, describe, expect, it, vi } from 'vitest'

const store = {
  categories: [],
  assets: [] as any[],
  byId: vi.fn(),
  listByCategory: vi.fn(() => []),
}

vi.mock('@/api', () => ({ adoptAssets: vi.fn(), proxyEnsure: vi.fn() }))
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
vi.mock('@/composables/stages/assetLoaderNode', () => ({
  createAssetLoaderNode: vi.fn(),
  canvasCenter: vi.fn(() => [0, 0]),
}))

import { useAssetsPanel } from './useAssetsPanel'

beforeEach(() => {
  vi.clearAllMocks()
  store.byId.mockReturnValue({ id: 5, name: 'ref', payload_url: '/view?filename=ref.png' })
})

describe('useAssetsPanel send to Eagle', () => {
  it('a queued send toasts as info, a sent one as success', async () => {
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
})
