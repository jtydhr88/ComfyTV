import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'

import { compile } from '@/director3d/agent/compile'
import { validate } from '@/director3d/agent/validate'
import { newComposition, type CharacterTrack, type Composition } from '@/director3d/model'
import { deletePicked } from '@/director3d/picked'
import { useDirector } from '@/director3d/store'
import { useTimeline } from '@/director3d/timelineState'
import { setKey, trackFor } from '@/director3d/trackEdit'
import TrackKey from '@/director3d/TrackKey.vue'

const keyed = () => {
  const c = compile(validate({ commands: [{ op: 'add_character', ref: 'hero', at: { x: 0, z: 0 } }] }), newComposition('Main'), {}).composition
  const id = c.characters[0].id
  const at = (x: Composition, time: number) => setKey(x, id, [], time, 'Camera', { position: { x: time, y: 0, z: 0 }, rotation: { x: 0, y: time, z: 0 } })
  return setKey(at(at(c, 0), 2), id, ['pose'], 2, 'Camera')
}

const track = () => {
  const c = useDirector.getState().composition!
  return trackFor(c.animation, c.characters[0].id)!
}

const pointer = (el: Element, type: string, clientX: number) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX, pointerId: 1 }))

async function render(prop: 'position' | null, duration = 10) {
  const c = keyed()
  useDirector.getState().open('n1', { ...c, animation: { ...c.animation, duration } })
  useTimeline.getState().set({ picked: null, time: 0 })
  const composition = useDirector((s) => s.composition!)
  const Host = defineComponent(() => () => h('div', { class: 'd3t-lane' }, [h(TrackKey, {
    composition: composition.value, track: track(), prop, time: 2, pps: 100,
    commit: useDirector.getState().commit, select: useDirector.getState().select, seek: (time: number) => useTimeline.getState().set({ time }),
  })]))
  const host = mount(Host)
  const el = host.element.querySelector('.d3t-key')!
  Object.assign(el, { setPointerCapture: () => {} })
  Object.assign(el.parentElement!, { setPointerCapture: () => {} })
  return { el, host }
}

describe('picking keyframes on the timeline', () => {
  it('picks a key on click, keeps it on a small wobble, and Delete removes only that property', async () => {
    const { el, host } = await render('position')
    useDirector.getState().select([])
    pointer(el, 'pointerdown', 200)
    pointer(el, 'pointermove', 203)
    pointer(el, 'pointerup', 203)
    await host.vm.$nextTick()
    expect(useTimeline.getState().picked).toEqual({ kind: 'key', trackId: track().track.id, prop: 'position', time: 2 })
    expect(useDirector.getState().selected).toEqual([track().track.targetId])
    expect(useTimeline.getState().time).toBe(2)
    expect((track().track as CharacterTrack).transformKeyframes.map((k) => k.time)).toEqual([0, 2])
    expect(el.classList.contains('is-picked')).toBe(true)
    expect(deletePicked()).toBe(true)
    const keys = (track().track as CharacterTrack).transformKeyframes
    expect(keys.map((k) => [k.time, k.position?.x, k.rotation?.y])).toEqual([[0, 0, 0], [2, undefined, 2]])
    expect(useTimeline.getState().picked).toBeNull()
    host.unmount()
  })

  it('moves only the dragged property live, in one undo step, and keeps it picked at its new time', async () => {
    const { el, host } = await render('position')
    const before = useDirector.getState().composition
    pointer(el, 'pointerdown', 200)
    pointer(el, 'pointermove', 230)
    await host.vm.$nextTick()
    expect((track().track as CharacterTrack).transformKeyframes.map((k) => k.time)).toEqual([0, 2, 2.3])
    expect(useTimeline.getState().time).toBe(2.3)
    pointer(el, 'pointermove', 250)
    pointer(el, 'pointerup', 250)
    const keys = (track().track as CharacterTrack).transformKeyframes
    expect(keys.map((k) => [k.time, k.position?.x, k.rotation?.y])).toEqual([[0, 0, 0], [2, undefined, 2], [2.5, 2, undefined]])
    expect((track().track as CharacterTrack).poseKeyframes.map((k) => k.time)).toEqual([2])
    expect(useTimeline.getState().picked).toMatchObject({ prop: 'position', time: 2.5 })
    expect(useDirector.getState().dragging).toBe(false)
    useDirector.getState().undo()
    expect(useDirector.getState().composition).toBe(before)
    host.unmount()
  })

  it('moves every property at that time from the collapsed row and merges into a key it lands on', async () => {
    const { el, host } = await render(null)
    pointer(el, 'pointerdown', 200)
    pointer(el, 'pointermove', 0)
    pointer(el, 'pointerup', 0)
    const tr = track().track as CharacterTrack
    expect(tr.transformKeyframes.map((k) => [k.time, k.position?.x, k.rotation?.y])).toEqual([[0, 2, 2]])
    expect(tr.poseKeyframes.map((k) => k.time)).toEqual([0])
    host.unmount()
  })

  it('draws a key past a shortened duration at the right edge', async () => {
    const { el, host } = await render('position', 1.5)
    expect((el as HTMLElement).style.left).toBe('150px')
    host.unmount()
  })

  it('deletes every property at that time when picked on the collapsed row', async () => {
    const { el, host } = await render(null)
    pointer(el, 'pointerdown', 200)
    pointer(el, 'pointerup', 200)
    expect(deletePicked()).toBe(true)
    const tr = track().track as CharacterTrack
    expect([tr.transformKeyframes.map((k) => k.time), tr.poseKeyframes]).toEqual([[0], []])
    host.unmount()
  })
})
