import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h, ref } from 'vue'

import { compile } from '@/director3d/agent/compile'
import { validate } from '@/director3d/agent/validate'
import { liveSegment, parseCurve, segmentCurve } from '@/director3d/curveEdit'
import CurveEditor from '@/director3d/CurveEditor.vue'
import { newComposition, type SpeedCurve } from '@/director3d/model'
import { escapePicked } from '@/director3d/picked'
import { useTimeline } from '@/director3d/timelineState'
import { moveKey, patchTrack, setKey, setSpeedCurve, trackFor, tracksOf } from '@/director3d/trackEdit'

const pointer = (el: Element, type: string, clientX: number, clientY: number) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX, clientY, pointerId: 1 }))
const easeIn: SpeedCurve = { preset: 'easeIn', x1: 0.42, y1: 0, x2: 1, y2: 1 }

function keyed() {
  const base = compile(validate({ commands: [{ op: 'add_prop', ref: 'box', asset: 'cube', at: { x: 0, z: 0 } }] }), newComposition('Main'), {}).composition
  const id = base.props[0].id
  let c = base
  for (const time of [0, 2, 4]) c = setKey(c, id, [], time, 'Camera', { position: { x: time, y: 0, z: 0 } })
  return { c, id, trackId: trackFor(c.animation, id)!.track.id }
}

describe('CurveEditor', () => {
  it('previews a handle drag and commits it once on release', async () => {
    const calls: [SpeedCurve, boolean | undefined][] = []
    const Host = defineComponent(() => {
      const curve = ref<SpeedCurve | undefined>(undefined)
      return () => h(CurveEditor, { curve: curve.value, onChange: (c: SpeedCurve, transient?: boolean) => { calls.push([c, transient]); curve.value = c } })
    })
    const host = mount(Host)
    const handle = host.element.querySelector('.d3t-curve-handle')!
    Object.assign(handle, { setPointerCapture: () => {} })
    pointer(handle, 'pointerdown', 20, 229)
    pointer(handle, 'pointermove', 72, 177)
    pointer(handle, 'pointermove', 124.5, -84.5)
    pointer(handle, 'pointerup', 124.5, -84.5)
    await host.vm.$nextTick()
    expect(calls.map(([, transient]) => transient)).toEqual([true, true, undefined])
    expect(calls.at(-1)![0]).toMatchObject({ preset: 'custom', x1: 0.5, y1: 1.5 })
    expect((host.element.querySelector('.d3t-curve-values input') as HTMLInputElement).value).toBe('0.5, 1.5, 1, 1')
    host.unmount()
  })

  it('reads four typed values, keeping x in range', () => {
    expect(parseCurve('0.2, -0.3, 1.4, 1.2')).toEqual({ preset: 'custom', x1: 0.2, y1: -0.3, x2: 1, y2: 1.2 })
    expect(parseCurve('0.2, 0.3, 1')).toBeNull()
    expect(parseCurve('a, 0, 1, 1')).toBeNull()
  })
})

describe('segment curve panel', () => {
  it('stays open only while the segment lies between two neighbouring keys of the selected object', () => {
    const { c, id, trackId } = keyed()
    const seg = { trackId, prop: 'position' as const, span: [2, 4] as [number, number] }
    expect(liveSegment(tracksOf(c.animation), seg, id)?.track.id).toBe(trackId)
    expect(liveSegment(tracksOf(c.animation), seg, 'someone-else')).toBeNull()
    expect(liveSegment(tracksOf(c.animation), { ...seg, span: [0, 4] }, id)).toBeNull()
    const moved = moveKey(c, trackFor(c.animation, id)!, 4, 3.5, 'position')
    expect(liveSegment(tracksOf(moved.animation), seg, id)).toBeNull()
  })

  it('shows the segment its own curve, else the whole track curve while no segment has one', () => {
    const { c, id } = keyed()
    const whole = patchTrack(c, trackFor(c.animation, id)!, { speedCurve: easeIn })
    expect(segmentCurve(trackFor(whole.animation, id)!, 'position', [2, 4])).toEqual(easeIn)
    const own = setSpeedCurve(c, trackFor(c.animation, id)!, 'position', [0, 2], { ...easeIn, preset: 'custom', y1: 0.3 })
    expect(segmentCurve(trackFor(own.animation, id)!, 'position', [0, 2])?.y1).toBe(0.3)
    expect(segmentCurve(trackFor(own.animation, id)!, 'position', [2, 4])).toBeUndefined()
  })

  it('closes on Esc before anything else lets go', () => {
    useTimeline.getState().set({ curve: { trackId: 't', prop: 'position', span: [0, 1] }, picked: { kind: 'key', trackId: 't', prop: null, time: 0 } })
    expect(escapePicked()).toBe(true)
    expect(useTimeline.getState()).toMatchObject({ curve: null, picked: { kind: 'key' } })
  })
})
