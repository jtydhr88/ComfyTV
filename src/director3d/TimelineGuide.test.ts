import { mount } from '@vue/test-utils'
import * as THREE from 'three'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

import { compile } from '@/director3d/agent/compile'
import { validate } from '@/director3d/agent/validate'
import type { DirectorEngine } from '@/director3d/engine'
import { followGuide, guideSeen, guideTarget } from '@/director3d/guideSteps'
import { newComposition } from '@/director3d/model'
import { useDirector } from '@/director3d/store'
import TimelineDock from '@/director3d/TimelineDock.vue'
import { useTimeline } from '@/director3d/timelineState'
import { trackFor } from '@/director3d/trackEdit'

const scene = () => compile(validate({ commands: [
  { op: 'add_character', ref: 'hero', at: { x: 0, z: 0 } },
  { op: 'add_prop', ref: 'box', asset: 'cube', at: { x: 1, z: 0 } },
] }), newComposition('Main'), {}).composition

const settle = async () => { for (let i = 0; i < 4; i++) await nextTick() }

describe('guide steps', () => {
  it('builds the track for the selected person, prop or group, else the first person', () => {
    const c = scene()
    expect(guideTarget(c, [c.props[0].id])).toBe(c.props[0].id)
    expect(guideTarget(c, [c.cameras[0].id])).toBe(c.characters[0].id)
    expect(guideTarget({ ...c, characters: [] }, [])).toBe(c.props[0].id)
    expect(guideTarget({ ...c, characters: [], props: [] }, [])).toBeNull()
  })

  it('moves on as the user does each step by hand, and ends when the path menu closes without a path', () => {
    const f = { owned: false, menu: false, bound: false, playing: false }
    expect(followGuide(0, f)).toBeUndefined()
    expect(followGuide(0, { ...f, owned: true })).toBe(1)
    expect(followGuide(1, { ...f, menu: true })).toBe(2)
    expect(followGuide(2, { ...f, menu: true })).toBeUndefined()
    expect(followGuide(2, { ...f, bound: true })).toBe(3)
    expect(followGuide(2, f)).toBeNull()
    expect(followGuide(3, { ...f, playing: true })).toBe(4)
    expect(followGuide(4, { ...f, playing: true })).toBeUndefined()
  })
})

describe('TimelineGuide', () => {
  it('walks through the steps with Next once, then stays away', async () => {
    const stored = new Map<string, string>()
    vi.stubGlobal('localStorage', { getItem: (k: string) => stored.get(k) ?? null, setItem: (k: string, v: string) => void stored.set(k, v) })
    const engine = { canvas: document.createElement('canvas'), root: new THREE.Group(), invalidate: () => {} } as unknown as DirectorEngine
    const c = scene()
    const hero = c.characters[0].id
    useDirector.getState().open('n1', c)
    useDirector.setState({ engine })
    useTimeline.getState().set({ time: 0, playing: false, guide: null, drawMenu: null })
    const host = mount(TimelineDock, { attachTo: document.body })
    await settle()
    const bubble = () => document.querySelector('.d3g-bubble')
    const nextButton = () => document.querySelector<HTMLButtonElement>('.d3g-foot .is-primary')!
    expect(bubble()?.textContent).toContain('1/5')
    nextButton().click()
    await settle()
    expect(useDirector.getState().selected).toEqual([hero])
    expect(trackFor(useDirector.getState().composition!.animation, hero)).toBeDefined()
    expect(useTimeline.getState().guide).toBe(1)
    nextButton().click()
    await settle()
    expect(useTimeline.getState()).toMatchObject({ guide: 2, drawMenu: { targetId: hero } })
    expect(document.querySelector('[data-guide="ring"]')).not.toBeNull()
    nextButton().click()
    await settle()
    expect(useDirector.getState().composition!.animation.motionPaths).toHaveLength(1)
    expect(useTimeline.getState()).toMatchObject({ guide: 3, drawMenu: null })
    nextButton().click()
    await settle()
    expect(useTimeline.getState()).toMatchObject({ guide: 4, playing: true })
    useTimeline.getState().set({ playing: false })
    await settle()
    document.querySelector<HTMLButtonElement>('.d3g-foot button')!.click()
    await settle()
    expect([useTimeline.getState().guide, guideSeen(), bubble()]).toEqual([null, true, null])
    host.unmount()
    const again = mount(TimelineDock, { attachTo: document.body })
    await settle()
    expect(useTimeline.getState().guide).toBeNull()
    again.unmount()
    vi.unstubAllGlobals()
    useDirector.setState({ engine: null })
  })
})
