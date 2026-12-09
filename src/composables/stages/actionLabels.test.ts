import { describe, it, expect } from 'vitest'
import {
  actionNamespace,
  actionLabelKey,
  actionTooltipKey,
  presetLabelKey,
  presetTooltipKey,
} from './actionLabels'
import { AUDIO_CHANGE_PRESETS } from './audioChangePresets'
import { IMAGE_EDIT_PRESETS } from './imageEditPresets'
import { IMAGE_VARIANT_PRESETS } from './imagePresets'
import { VIDEO_CHANGE_PRESETS } from './videoChangePresets'
import { i18n } from '@/i18n'

describe('actionLabels', () => {
  it('actionNamespace maps image-picker → image', () => {
    expect(actionNamespace('image-picker')).toBe('image')
  })
  it('actionNamespace passes through other kinds', () => {
    expect(actionNamespace('image')).toBe('image')
    expect(actionNamespace('video')).toBe('video')
    expect(actionNamespace('audio')).toBe('audio')
  })
  it('actionLabelKey builds key from kind + id', () => {
    expect(actionLabelKey('image', 'refine')).toBe('actions.image.refine.label')
    expect(actionLabelKey('image-picker', 'send')).toBe('actions.image.send.label')
  })
  it('actionTooltipKey builds key from kind + id', () => {
    expect(actionTooltipKey('video', 'clip')).toBe('actions.video.clip.tooltip')
  })
  it('presetLabelKey builds key from category + id', () => {
    expect(presetLabelKey('imageVariant', 'face-3view'))
      .toBe('presets.imageVariant.face-3view.label')
  })
  it('presetTooltipKey builds key from category + id', () => {
    expect(presetTooltipKey('imageEdit', 'denoise'))
      .toBe('presets.imageEdit.denoise.tooltip')
  })
})

describe('preset labels', () => {
  it('every follow-up preset has a label and tooltip in both locales', () => {
    const missing = [...IMAGE_VARIANT_PRESETS, ...IMAGE_EDIT_PRESETS, ...VIDEO_CHANGE_PRESETS, ...AUDIO_CHANGE_PRESETS]
      .flatMap(p => [presetLabelKey(p.category, p.id), presetTooltipKey(p.category, p.id)])
      .flatMap(key => (['en', 'zh'] as const).filter(l => !i18n.global.te(key, l)).map(l => `${l} ${key}`))
    expect(missing).toEqual([])
  })
})
