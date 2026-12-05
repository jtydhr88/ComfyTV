import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import { compile } from '@/director3d/agent/compile'
import { validate } from '@/director3d/agent/validate'
import { newComposition, type CharacterTrack, type Composition } from '@/director3d/model'
import { keySpan, rescaleTrack } from '@/director3d/rangeEdit'
import { useDirector } from '@/director3d/store'
import { setKey, setSpeedCurve, trackFor } from '@/director3d/trackEdit'
import TrackRange from '@/director3d/TrackRange.vue'

const scene = () => {
  const c = compile(validate({ commands: [{ op: 'add_character', ref: 'hero', at: { x: 0, z: 0 } }] }), newComposition('Main'), {}).composition
  const id = c.characters[0].id
  let next = setKey(setKey(c, id, ['position'], 2, 'Camera'), id, ['position'], 4, 'Camera', { position: { x: 4, y: 0, z: 0 } })
  next = setKey(next, id, ['pose'], 3, 'Camera')
  return setSpeedCurve(next, trackFor(next.animation, id)!, 'position', [2, 4], { preset: 'easeIn', x1: 0.42, y1: 0, x2: 1, y2: 1 })
}
const track = (c: Composition) => trackFor(c.animation, c.characters[0].id)!

describe('rescaleTrack', () => {
  it('spans the keys and maps keys, pose keys and segment curves into the new range', () => {
    const c = scene()
    expect(keySpan(track(c))).toEqual([2, 4])
    const next = rescaleTrack(c, track(c), [2, 4], [1, 5])
    const tr = track(next).track as CharacterTrack
    expect(tr.transformKeyframes.map((k) => k.time)).toEqual([1, 5])
    expect(tr.poseKeyframes.map((k) => k.time)).toEqual([3])
    expect(tr.speedCurveSegments?.map((s) => [s.start, s.end])).toEqual([[1, 5]])
  })
})

describe('TrackRange', () => {
  it('stretches the track from its end handle in one undo step', async () => {
    const c = scene()
    useDirector.getState().open('n1', c)
    const now = () => useDirector.getState().composition!
    const host = mount({ components: { TrackRange }, template: '<div><TrackRange v-bind="$attrs" /></div>' }, { attrs: { composition: now(), track: track(now()), pps: 100, commit: useDirector.getState().commit } })
    const end = host.element.querySelectorAll('.d3t-bar-edge')[1]
    Object.assign(end, { setPointerCapture: () => {} })
    const pointer = (type: string, clientX: number) => end.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX, pointerId: 1 }))
    pointer('pointerdown', 400)
    pointer('pointermove', 500)
    pointer('pointermove', 600)
    pointer('pointerup', 600)
    expect((track(now()).track as CharacterTrack).transformKeyframes.map((k) => k.time)).toEqual([2, 6])
    expect(useDirector.getState().dragging).toBe(false)
    useDirector.getState().undo()
    expect(useDirector.getState().composition).toBe(c)
    host.unmount()
  })
})
