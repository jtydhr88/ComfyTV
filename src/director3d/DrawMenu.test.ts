import { mount } from '@vue/test-utils'
import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'

import { t } from '@/director3d/host/i18n'
import { compile } from '@/director3d/agent/compile'
import { validate } from '@/director3d/agent/validate'
import DrawMenu from '@/director3d/DrawMenu.vue'
import type { DirectorEngine } from '@/director3d/engine'
import { newComposition, type Composition } from '@/director3d/model'
import PathSketch from '@/director3d/PathSketch.vue'
import { useDirector } from '@/director3d/store'
import { useTimeline } from '@/director3d/timelineState'
import { setKey } from '@/director3d/trackEdit'

const scene = (): Composition => compile(validate({ commands: [{ op: 'add_character', ref: 'hero', at: { x: 0, z: 0 } }] }), newComposition('Main'), {}).composition

function menu(c: Composition, target = c.characters[0].id) {
  useDirector.getState().open('n1', c)
  const composition = useDirector((s) => s.composition!)
  const Host = defineComponent(() => () => h('div', [h(DrawMenu, { targetId: target, composition: composition.value, commit: useDirector.getState().commit })]))
  const host = mount(Host, { attachTo: document.body })
  return { host, button: host.element.querySelector('.d3t-draw') as HTMLButtonElement, tick: () => host.vm.$nextTick() }
}

const tool = (label: string) => [...document.querySelectorAll('.d3t-menu button')].find((b) => b.textContent === label) as HTMLButtonElement

describe('DrawMenu', () => {
  it('marks a track that already moves by a path or position keys', () => {
    const c = scene()
    const id = c.characters[0].id
    const plain = menu(c)
    expect(plain.button.classList.contains('is-bound')).toBe(false)
    plain.host.unmount()
    const keyed = menu(setKey(c, id, ['position'], 1, 'Camera'))
    expect(keyed.button.classList.contains('is-bound')).toBe(true)
    keyed.host.unmount()
  })

  it('names a preset after its shape with a number and pauses playback to draw', async () => {
    const m = menu(scene())
    m.button.click()
    await m.tick()
    tool(t('d3t.draw.ring')).click()
    await m.tick()
    const ring = useDirector.getState().composition!.animation.motionPaths[0]
    expect(ring.name).toBe(t('d3t.pathNumbered', t('d3t.draw.ring'), 1))
    expect(useTimeline.getState().picked).toEqual({ kind: 'path', pathId: ring.id, editing: true })
    expect([useDirector.getState().tab, useDirector.getState().selected]).toEqual(['motion', [useDirector.getState().composition!.characters[0].id]])
    useTimeline.getState().set({ playing: true, picked: { kind: 'key', trackId: 'x', prop: null, time: 0 } })
    m.button.click()
    await m.tick()
    tool(t('d3t.draw.pen')).click()
    const s = useTimeline.getState()
    expect([s.playing, s.picked, s.drawing?.tool]).toEqual([false, null, 'pen'])
    m.host.unmount()
    useTimeline.getState().set({ drawing: null })
  })

  it('draws nothing for a camera other than the main camera, as the original', async () => {
    const c = compile(validate({ commands: [{ op: 'add_camera', ref: 'side', shot_size: 'full', side: 'left' }] }), scene(), {}).composition
    const m = menu(c, c.cameras[1].id)
    for (const label of [t('d3t.draw.ring'), t('d3t.draw.pen')]) {
      m.button.click()
      await m.tick()
      tool(label).click()
      await m.tick()
    }
    expect([useDirector.getState().composition!.animation.motionPaths, useTimeline.getState().drawing]).toEqual([[], null])
    m.host.unmount()
  })
})

describe('PathSketch', () => {
  it('turns the transform gizmo off while drawing', () => {
    const c = scene()
    const engine = {
      canvas: document.createElement('canvas'),
      invalidate: () => {},
      root: new THREE.Group(),
      gizmo: { controls: { enabled: true } },
      controls: { enabled: true },
      pointer: { groundPoint: () => null },
    } as unknown as DirectorEngine
    const host = mount(PathSketch, { props: { engine, drawing: { targetId: c.characters[0].id, tool: 'pen' }, composition: c, commit: () => {} } })
    expect(engine.gizmo.controls.enabled).toBe(false)
    host.unmount()
    expect(engine.gizmo.controls.enabled).toBe(true)
  })

  it('turns pen clicks into a curve and picks the new path', () => {
    const c = scene()
    const hero = c.characters[0].id
    useDirector.getState().open('n1', c)
    const spots = [{ x: 2, y: 0, z: 2 }, { x: 4, y: 0, z: 0 }]
    const canvas = Object.assign(document.createElement('canvas'), { setPointerCapture: () => {} })
    const engine = {
      canvas, invalidate: () => {}, root: new THREE.Group(), gizmo: { controls: { enabled: true } }, controls: { enabled: true }, pointer: { groundPoint: () => spots.shift() },
    } as unknown as DirectorEngine
    const host = mount(PathSketch, { props: { engine, drawing: { targetId: hero, tool: 'pen' }, composition: c, commit: useDirector.getState().commit } })
    for (let i = 0; i < 2; i++) {
      canvas.dispatchEvent(new PointerEvent('pointerdown', { button: 0 }))
      canvas.dispatchEvent(new PointerEvent('pointerup'))
    }
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
    const path = useDirector.getState().composition!.animation.motionPaths[0]
    expect(path.bezierPoints![1]).toMatchObject({ in: { x: 2 - 4 / 6 }, handleMode: 'asymmetric' })
    expect([useTimeline.getState().picked, useDirector.getState().tab]).toEqual([{ kind: 'path', pathId: path.id, editing: true }, 'motion'])
    host.unmount()
  })
})
