import { describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/comfyApp', () => ({ app: {} }))

import { LOOK_MODULES, MOVE_MODULES, pickLook, presetPreview } from './presetLibrary'
import { hasToken } from './text'

const look = (id: string) => LOOK_MODULES.find(m => m.id === `look:${id}`)!

describe('preset library', () => {
  it('every preset has a label key and a prompt', () => {
    for (const m of [...MOVE_MODULES, ...LOOK_MODULES]) {
      expect(m.labelKey).toBeTruthy()
      expect(m.body.trim()).toBeTruthy()
    }
    expect(new Set([...MOVE_MODULES, ...LOOK_MODULES].map(m => m.id)).size).toBe(MOVE_MODULES.length + LOOK_MODULES.length)
  })

  it('moves and looks have a preview, angles do not', () => {
    expect(presetPreview(MOVE_MODULES.find(m => m.id === 'move:pushIn')!)).toBe('/comfytv/prompt_presets/camera/pushIn.webp')
    expect(presetPreview(look('noir'))).toBe('/comfytv/prompt_presets/looks/noir.webp')
    expect(presetPreview(MOVE_MODULES.find(m => m.id === 'angle:level')!)).toBe('')
  })

  it('picking a look replaces the look already in the prompt', () => {
    const first = pickLook('a cat on a roof', look('noir'))
    expect(hasToken(first, look('noir').body)).toBe(true)
    const second = pickLook(first, look('cyberpunk'))
    expect(hasToken(second, look('noir').body)).toBe(false)
    expect(hasToken(second, look('cyberpunk').body)).toBe(true)
    expect(second.startsWith('a cat on a roof')).toBe(true)
  })

  it('picking the active look again removes it', () => {
    const on = pickLook('a cat', look('ink-wash'))
    expect(pickLook(on, look('ink-wash'))).toBe('a cat')
  })
})
