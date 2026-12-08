import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'

import { assetEntry, MEDIA_PROP } from '@/composables/stages/mediaOrder'

import { useMediaStrip } from './useMediaStrip'

vi.mock('vue-i18n', async (orig) => ({
  ...(await orig<typeof import('vue-i18n')>()),
  useI18n: () => ({ t: (k: string) => k }),
}))
vi.mock('@/composables/stages/stageMeta', () => ({
  getStageMeta: () => ({ workflow_kind: 'video' }),
}))
vi.mock('@/composables/stages/assetSlots', async (orig) => ({
  ...(await orig<typeof import('@/composables/stages/assetSlots')>()),
  fetchImageSlotOptionsCached: vi.fn(async (_kind: string, label: string) =>
    label === 'I2V' ? [{ slot: 0, nodeTitles: ['Start'] }] : []),
  fetchWorkflowMetaCached: vi.fn(async () => ({})),
}))

describe('useMediaStrip warnings', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.useFakeTimers()
  })
  afterEach(() => vi.useRealTimers())

  it('re-checks the reference warning when the workflow changes', async () => {
    const widget = { name: 'workflow', value: 'T2V', callback: undefined as undefined | ((v: unknown) => void) }
    const node = {
      comfyClass: 'ComfyTV.VideoStage',
      widgets: [widget],
      inputs: [{ name: 'images.image0' }],
      properties: { [MEDIA_PROP]: { image: [assetEntry(1)] } },
    }
    const scope = effectScope()
    const strip = scope.run(() => useMediaStrip(() => node as any, { types: ['image'] }))!
    strip.init()
    await vi.advanceTimersByTimeAsync(400)
    expect(strip.warnings.value).toEqual(['imageRefs.warnNoSlots'])

    widget.value = 'I2V'
    widget.callback?.('I2V')
    await vi.advanceTimersByTimeAsync(400)
    expect(strip.warnings.value).toEqual([])
    scope.stop()
  })
})
