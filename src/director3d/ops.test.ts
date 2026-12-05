import { describe, expect, it } from 'vitest'

import { newComposition, type Camera, type Composition } from '@/director3d/model'
import { addCamera, addCharacter, addEmptyObject, addProp, duplicateEntity, groupEntities, removeEntities, ungroup } from '@/director3d/ops'

function crowd(): { c: Composition; ids: string[] } {
  let c = newComposition('Main')
  const ids: string[] = []
  for (const x of [0, 1, 2]) {
    const [next, id] = addCharacter(c, 'mannequin', { x, y: 0, z: 0 }, 0)
    c = next
    ids.push(id)
  }
  return { c, ids }
}

function watched(c: Composition, group: string): [Composition, string] {
  const [next, cam] = addCamera(c, { lookAtTarget: group, followTargetId: group })
  const track = { id: 'tr', targetId: group, keyframes: [] } as unknown as Composition['animation']['groupTracks'][number]
  return [{ ...next, animation: { ...next.animation, groupTracks: [track] } }, cam]
}

it('gives a new person no shadow', () => {
  expect(crowd().c.characters.map((e) => e.shadowEnabled)).toEqual([false, false, false])
})

it('deletes the members along with their group', () => {
  const { c, ids } = crowd()
  const [withProp, box] = addProp(c, 'mesh_cube', { x: 4, y: 0, z: 0 })
  const [grouped, group] = groupEntities(withProp, [{ kind: 'character', id: ids[0] }, { kind: 'character', id: ids[1] }])!
  const left = removeEntities(grouped, [group])
  expect(left.characterGroups).toEqual([])
  expect(left.characters.map((e) => e.id)).toEqual([ids[2]])
  expect(left.props.map((e) => e.id)).toEqual([box])
})

it('duplicates a person, a prop and a camera beside the source, but not an empty object', () => {
  const { c, ids } = crowd()
  const [withProp, box] = addProp(c, 'mesh_cube', { x: 4, y: 0, z: 0 })
  const [withCam, cam] = addCamera(withProp, { screenshots: [{ id: 's1' } as Camera['screenshots'][number]] })
  const [withEmpty, empty] = addEmptyObject(withCam)
  const [a, person] = duplicateEntity(withEmpty, { kind: 'character', id: ids[1] })!
  const copy = a.characters.find((e) => e.id === person)!
  expect(copy.position.x).toBeCloseTo(1.8)
  expect(copy.label).not.toBe(a.characters[1].label)
  const [b, prop] = duplicateEntity(a, { kind: 'prop', id: box })!
  expect(b.props.find((e) => e.id === prop)!.position.x).toBeCloseTo(4.5)
  const [d, camCopy] = duplicateEntity(b, { kind: 'camera', id: cam })!
  expect(d.cameras.find((e) => e.id === camCopy)!.screenshots[0].id).not.toBe('s1')
  expect(duplicateEntity(d, { kind: 'emptyObject', id: empty })).toBeNull()
})

describe('a group that goes away', () => {
  it('takes its track and the camera targets on it when ungrouped', () => {
    const { c, ids } = crowd()
    const [grouped, group] = groupEntities(c, ids.map((id) => ({ kind: 'character' as const, id })))!
    const [scene, cam] = watched(grouped, group)
    const left = ungroup(scene, [group])
    expect(left.characterGroups).toEqual([])
    expect(left.characters).toHaveLength(3)
    expect(left.animation.groupTracks).toEqual([])
    const camera = left.cameras.find((e) => e.id === cam)!
    expect(camera.lookAtTarget).toBe('')
    expect(camera.followTargetId).toBeUndefined()
  })

  it('cleans up the same way when it falls under two members', () => {
    const { c, ids } = crowd()
    const [grouped, group] = groupEntities(c, [{ kind: 'character', id: ids[0] }, { kind: 'character', id: ids[1] }])!
    const [scene, cam] = watched(grouped, group)
    const left = removeEntities(scene, [ids[0]])
    expect(left.characterGroups).toEqual([])
    expect(left.animation.groupTracks).toEqual([])
    expect(left.cameras.find((e) => e.id === cam)!.lookAtTarget).toBe('')
  })
})
