import { describe, expect, it } from 'vitest'

import { t } from '@/director3d/host/i18n'
import { compile } from '@/director3d/agent/compile'
import { validate } from '@/director3d/agent/validate'
import { NO_TARGET } from '@/director3d/cameraPose'
import { MAIN_CAMERA_ID, MAIN_CAMERA_TRACK_ID, newComposition, type Composition } from '@/director3d/model'
import { rowsOf, valueOf } from '@/director3d/timelineRows'
import { ensureTrack, setKey } from '@/director3d/trackEdit'

const scene = () => compile(validate({ commands: [{ op: 'add_character', ref: 'hero', at: { x: 0, z: 0 } }] }), newComposition('Main'), {}).composition
const camera = (c: Composition, patch: object) => ({ ...c, cameras: c.cameras.map((e) => (e.id === MAIN_CAMERA_ID ? { ...e, ...patch } : e)) })

describe('rowsOf', () => {
  it('lists only the keyed properties of a track', () => {
    const c = scene()
    const id = c.characters[0].id
    const empty = ensureTrack(c, id, 'Camera')![0]
    expect(rowsOf(empty).map((r) => [r.targetId, r.props])).toEqual([[id, []], [MAIN_CAMERA_ID, []]])
    const keyed = setKey(setKey(empty, id, ['scale'], 1, 'Camera'), id, ['pose'], 2, 'Camera')
    expect(rowsOf(keyed)[0].props).toEqual(['scale', 'pose'])
  })

  it('names the camera track after the main camera, whatever the saved name', () => {
    const c = setKey(scene(), MAIN_CAMERA_ID, ['fov'], 1, 'Saved name')
    expect(rowsOf(c).filter((r) => r.ref?.kind === 'camera').map((r) => [r.key, r.name])).toEqual([[MAIN_CAMERA_TRACK_ID, t('d3t.mainCamera')]])
  })

  it('labels a property with its last key at or before the time, not the interpolated value', () => {
    const c = scene()
    const id = c.characters[0].id
    let keyed = c
    for (const time of [1, 3]) keyed = setKey(keyed, id, [], time, 'Camera', { position: { x: time, y: 0, z: 0.5 } })
    const ref = rowsOf(keyed)[0].ref
    expect([0, 1, 2.5, 3, 9].map((time) => valueOf(ref, 'position', time))).toEqual(['1,0,0.5', '1,0,0.5', '1,0,0.5', '3,0,0.5', '3,0,0.5'])
    expect(valueOf(ref, 'rotation', 2)).toBe('')
  })

  it('shows the target of a following or looking camera in place of its keys', () => {
    const c = scene()
    const hero = c.characters[0]
    const rows = rowsOf(camera(c, { followTargetId: hero.id, lookAtTarget: hero.id }))
    const main = rows.find((r) => r.targetId === MAIN_CAMERA_ID)!
    expect(main.props).toEqual(['position', 'lookAt'])
    expect(main.held).toEqual({ position: t('d3t.following', hero.label), lookAt: t('d3t.lookingAt', hero.label) })
    expect(rowsOf(camera(c, { lookAtTarget: NO_TARGET })).find((r) => r.targetId === MAIN_CAMERA_ID)!.props).toEqual([])
  })
})
