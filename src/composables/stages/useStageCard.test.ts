import { beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'

vi.mock('@/composables/stages/stageActions', () => ({
  ACTIONS_BY_KIND: {
    'image-batch': [
      { id: 'plain' },
      { id: 'withpresets', presets: [{ id: 'p1' }, { id: 'p2' }] },
    ],
  },
}))

import {
  contextSummaryOf,
  slotNameOf,
  formatSlot,
  parsePoolCount,
  poolPreviewTypeOf,
  progressFallbackOf,
  progressPercentOf,
  slotCategory,
  useStageCard,
} from './useStageCard'

const PLAIN = { id: 'plain' } as any
const WITH_PRESETS = { id: 'withpresets', presets: [{ id: 'p1' }, { id: 'p2' }] } as any

function state(over: Record<string, unknown> = {}) {
  return {
    kind: 'image-batch',
    inputs: [],
    pool: null,
    mainPrompt: '',
    preparingWorkflow: false,
    progress: null,
    ...over,
  } as any
}

describe('formatSlot', () => {
  it('formats namespaced indexed slots, passes others through', () => {
    expect(formatSlot('images.image0')).toBe('image #0')
    expect(formatSlot('texts.text12')).toBe('text #12')
    expect(formatSlot('plain')).toBe('plain')
    expect(formatSlot('a.bare')).toBe('bare')
  })
})

describe('parsePoolCount', () => {
  it('counts images, tolerates bad input', () => {
    expect(parsePoolCount(JSON.stringify({ images: [1, 2, 3] }))).toBe(3)
    expect(parsePoolCount('{bad')).toBe(0)
    expect(parsePoolCount(null)).toBe(0)
    expect(parsePoolCount('{"images":5}')).toBe(0)
  })
})

describe('progressPercentOf', () => {
  it('clamps 0..100, 0 when no max', () => {
    expect(progressPercentOf({ value: 1, max: 4 })).toBe(25)
    expect(progressPercentOf({ value: 9, max: 4 })).toBe(100)
    expect(progressPercentOf(null)).toBe(0)
    expect(progressPercentOf({ value: 1, max: 0 })).toBe(0)
  })
})

describe('slotCategory / contextSummaryOf', () => {
  it('strips namespace and trailing digits', () => {
    expect(slotCategory('images.image0')).toBe('image')
    expect(slotCategory('texts.text12')).toBe('text')
    expect(slotCategory('plain')).toBe('plain')
    expect(slotCategory('a.b-c')).toBe('b-c')
  })

  it('summarizes counts per input kind', () => {
    expect(contextSummaryOf(['images.image0', 'images.image1', 'texts.text0']))
      .toBe('image ×2 · text')
    expect(contextSummaryOf([])).toBe('')
  })

  it('names plain inputs with the given label', () => {
    expect(contextSummaryOf(['text'], (s) => (s === 'text' ? '文本' : s))).toBe('文本')
  })
})

describe('poolPreviewTypeOf', () => {
  it('maps picker kinds, defaults to images', () => {
    expect(poolPreviewTypeOf('audio-picker')).toBe('COMFYTV_AUDIOS')
    expect(poolPreviewTypeOf('video-picker')).toBe('COMFYTV_VIDEOS')
    expect(poolPreviewTypeOf('image-picker')).toBe('COMFYTV_IMAGES')
    expect(poolPreviewTypeOf('image')).toBe('COMFYTV_IMAGES')
  })
})

describe('progressFallbackOf', () => {
  it('formats value / max, null without progress', () => {
    expect(progressFallbackOf({ value: 3, max: 10 })).toBe('3 / 10')
    expect(progressFallbackOf(null)).toBeNull()
    expect(progressFallbackOf(undefined)).toBeNull()
  })
})

describe('useStageCard — action/preset menu', () => {
  beforeEach(() => vi.clearAllMocks())

  it('exposes the actions for the stage kind', () => {
    const c = useStageCard(() => state(), vi.fn())
    expect(c.stageActions.value.map((a: any) => a.id)).toEqual(['plain', 'withpresets'])
  })

  it('a preset-less action fires onAction immediately', () => {
    const onAction = vi.fn()
    const c = useStageCard(() => state(), onAction)
    c.onActionClick(PLAIN)
    expect(onAction).toHaveBeenCalledWith('plain')
    expect(c.openActionId.value).toBeNull()
  })

  it('a preset action toggles the open menu instead of firing', () => {
    const onAction = vi.fn()
    const c = useStageCard(() => state(), onAction)
    c.onActionClick(WITH_PRESETS)
    expect(onAction).not.toHaveBeenCalled()
    expect(c.openActionId.value).toBe('withpresets')
    expect(c.openPresets.value.map((p: any) => p.id)).toEqual(['p1', 'p2'])
    c.onActionClick(WITH_PRESETS)
    expect(c.openActionId.value).toBeNull()
  })

  it('picking a preset fires the composed action id and closes the menu', () => {
    const onAction = vi.fn()
    const c = useStageCard(() => state(), onAction)
    c.onActionClick(WITH_PRESETS)
    c.onPresetClick({ id: 'p2' } as any)
    expect(onAction).toHaveBeenCalledWith('withpresets:p2')
    expect(c.openActionId.value).toBeNull()
  })

  it('onPresetClick is a no-op when no menu is open', () => {
    const onAction = vi.fn()
    const c = useStageCard(() => state(), onAction)
    c.onPresetClick({ id: 'p1' } as any)
    expect(onAction).not.toHaveBeenCalled()
  })
})

describe('useStageCard — run gating + inputs', () => {
  it('canRun: false only while preparing, otherwise true even without a prompt', () => {
    expect(useStageCard(() => state({ preparingWorkflow: true, mainPrompt: 'x' }), vi.fn()).canRun.value).toBe(false)
    expect(useStageCard(() => state({ mainPrompt: '  hi ' }), vi.fn()).canRun.value).toBe(true)
    expect(useStageCard(() => state({ mainPrompt: '   ' }), vi.fn()).canRun.value).toBe(true)
    expect(useStageCard(() => state({ inputs: [{ slot: 'x', source: 'upstream' }] }), vi.fn()).canRun.value).toBe(true)
  })

  it('connectedInputs keeps only upstream / upstream-pending', () => {
    const c = useStageCard(() => state({ inputs: [
      { slot: 'a', source: 'upstream' },
      { slot: 'b', source: 'empty' },
      { slot: 'c', source: 'upstream-pending' },
    ] }), vi.fn())
    expect(c.connectedInputs.value.map((i: any) => i.slot)).toEqual(['a', 'c'])
  })

  it('pool derives from state.pool then the batch input; count parses images', () => {
    const c = useStageCard(() => state({
      pool: JSON.stringify({ images: [1, 2] }),
      inputs: [{ slot: 'batch', source: 'upstream', content: 'ignored' }],
    }), vi.fn())
    expect(c.poolCount.value).toBe(2)
    expect(c.pickerSource.value).toBe('upstream')
  })

  it('upstreamBatchUrls lists the urls of the live upstream batch', () => {
    const batch = JSON.stringify({ images: [
      { index: '1', image_url: '/a.png' },
      { index: '2', image_url: '/b.png' },
    ] })
    const c = useStageCard(() => state({
      inputs: [{ slot: 'batch', source: 'upstream', content: batch }],
    }), vi.fn())
    expect(c.upstreamBatchUrls.value).toEqual(['/a.png', '/b.png'])
  })

  it('upstreamBatchUrls handles a single upstream image url', () => {
    const c = useStageCard(() => state({
      inputs: [{ slot: 'batch', source: 'upstream', content: '/single.png' }],
    }), vi.fn())
    expect(c.upstreamBatchUrls.value).toEqual(['/single.png'])
  })

  it('upstreamBatchUrls is empty when nothing is connected upstream', () => {
    const c = useStageCard(() => state({
      inputs: [{ slot: 'batch', source: 'empty', content: null }],
    }), vi.fn())
    expect(c.upstreamBatchUrls.value).toEqual([])
  })

  it('contextSummary and poolPreviewType derive from state', () => {
    const c = useStageCard(() => state({ inputs: [
      { slot: 'images.image0', source: 'upstream' },
      { slot: 'images.image1', source: 'upstream-pending' },
      { slot: 'texts.text0', source: 'empty' },
    ] }), vi.fn())
    expect(c.contextSummary.value).toBe('image ×2')
    expect(c.poolPreviewType.value).toBe('COMFYTV_IMAGES')
  })

  it('confirmingClear resets when the pool empties', async () => {
    const st = ref(state({ pool: JSON.stringify({ images: [1] }) }))
    const c = useStageCard(() => st.value, vi.fn())
    c.confirmingClear.value = true
    st.value = state({ pool: JSON.stringify({ images: [] }) })
    await nextTick()
    expect(c.confirmingClear.value).toBe(false)
  })
})

describe('slotNameOf', () => {
  it('uses the localized input name of a plain input', () => {
    const node = { inputs: [{ name: 'text', localized_name: '文本' }] }
    expect(slotNameOf(node, 'text')).toBe('文本')
    expect(slotNameOf(node, 'images.image1')).toBe('image #1')
    expect(slotNameOf(undefined, 'audio')).toBe('audio')
  })
})
