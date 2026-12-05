import { describe, expect, it } from 'vitest'

import { compile } from '@/director3d/agent/compile'
import { validate } from '@/director3d/agent/validate'
import { MAIN_CAMERA_ID, newComposition, type Composition } from '@/director3d/model'
import { attachPath, patchPath } from '@/director3d/pathBind'
import { editing, shownTracks, yawLocked } from '@/director3d/pathView'
import { escapePicked, pickPath } from '@/director3d/picked'
import { useDirector } from '@/director3d/store'
import { useTimeline } from '@/director3d/timelineState'
import { setKey, trackFor } from '@/director3d/trackEdit'

const scene = (): Composition => {
  const commands = [{ op: 'add_character', ref: 'hero', at: { x: 0, z: 0 } }, { op: 'add_prop', ref: 'box', asset: 'cube', at: { x: 0.8, z: 0.5 } }]
  const c = compile(validate({ commands }), newComposition('Main'), {}).composition
  const [hero, box] = [c.characters[0].id, c.props[0].id]
  const keyed = setKey(setKey(c, MAIN_CAMERA_ID, ['position'], 0, 'Camera'), MAIN_CAMERA_ID, ['position'], 2, 'Camera', { position: { x: 1, y: 2, z: 3 } })
  return attachPath(attachPath(keyed, hero, 'line', undefined, 'Camera', 'Line'), box, 'ring', undefined, 'Camera', 'Ring')
}

const targets = (c: Composition, selected: string[], picked: Parameters<typeof shownTracks>[2]) => shownTracks(c, selected, picked).map((r) => r.track.targetId)

describe('shownTracks', () => {
  it('shows the selected objects, else the active camera, plus whatever is picked', () => {
    const c = scene()
    const [hero, box] = [c.characters[0].id, c.props[0].id]
    expect(targets(c, [], null)).toEqual([MAIN_CAMERA_ID])
    expect(targets(c, [hero], null)).toEqual([hero])
    const boxPath = trackFor(c.animation, box)!.track.motionPathId!
    expect(targets(c, [hero], { kind: 'path', pathId: boxPath, editing: true })).toEqual([hero, box])
    expect(targets(c, ['without-track'], null)).toEqual([MAIN_CAMERA_ID])
    const camTrack = trackFor(c.animation, MAIN_CAMERA_ID)!.track.id
    expect(targets(c, [hero], { kind: 'key', trackId: camTrack, prop: null, time: 0 })).toEqual([hero, MAIN_CAMERA_ID])
  })
})

describe('yawLocked', () => {
  it('locks the Y rotation of a character or prop that faces along an enabled path', () => {
    const c = scene()
    const [hero, box] = [c.characters[0].id, c.props[0].id]
    expect([yawLocked(c, hero), yawLocked(c, box), yawLocked(c, MAIN_CAMERA_ID)]).toEqual([true, true, false])
    const path = c.animation.motionPaths.find((p) => p.id === trackFor(c.animation, hero)!.track.motionPathId)!
    expect(yawLocked(patchPath(c, { ...path, orientToPath: false }), hero)).toBe(false)
    expect(yawLocked(patchPath(c, { ...path, enabled: false }), hero)).toBe(false)
  })
})

describe('editing a path', () => {
  it('edits a picked point or a path picked to edit, and Esc steps out of editing before letting go', () => {
    const c = scene()
    const hero = c.characters[0].id
    const pathId = trackFor(c.animation, hero)!.track.motionPathId!
    expect(editing({ kind: 'point', pathId, index: 0 }, pathId)).toBe(true)
    expect(editing({ kind: 'path', pathId, editing: false }, pathId)).toBe(false)
    expect(editing({ kind: 'path', pathId, editing: true }, 'other')).toBe(false)
    useDirector.getState().open('n1', c)
    pickPath(pathId, 1)
    expect(useTimeline.getState().picked).toEqual({ kind: 'point', pathId, index: 1 })
    expect(escapePicked()).toBe(true)
    expect(useTimeline.getState().picked).toEqual({ kind: 'path', pathId, editing: false })
    expect(useDirector.getState().selected).toEqual([hero])
    expect(escapePicked()).toBe(true)
    expect(useTimeline.getState().picked).toBeNull()
    expect(escapePicked()).toBe(false)
    pickPath(pathId)
    expect(useTimeline.getState().picked).toEqual({ kind: 'path', pathId, editing: true })
  })
})
