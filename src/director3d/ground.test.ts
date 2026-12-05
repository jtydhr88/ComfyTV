import { expect, it } from 'vitest'

import { groundMoves, snapByDefault, snapsToGround } from '@/director3d/ground'
import { newComposition, vec, type Composition, type SpaceSettings } from '@/director3d/model'
import { addCharacter, addProp } from '@/director3d/ops'

const space = (kind: 'mesh' | 'splat', groundSnap = true): SpaceSettings =>
  ({ kind, url: 'u', name: 'n', shDegree: 0, position: vec(), rotation: vec(), scale: vec(1, 1, 1), groundSnap })

function scene(s?: SpaceSettings): [Composition, string, string, string] {
  let c = newComposition('Main')
  c = { ...c, environment: { ...c.environment, space: s } }
  const [a, on] = addCharacter(c, 'mannequin', { x: 0, y: 1.5, z: 0 })
  const [b, off] = addCharacter(a, 'mannequin', { x: 2, y: 1.5, z: 0 }, 0, { panoramaGroundSnapEnabled: false })
  const [d, box] = addProp(b, 'mesh_cube', { x: 4, y: 1.5, z: 0 })
  return [d, on, off, box]
}

const floor = (x: number) => x / 10

it('turns the switch of new people on in a panorama mesh, and in a splat while its switch is on', () => {
  expect(snapByDefault(newComposition('Main'))).toBe(false)
  expect(scene(space('mesh'))[0].characters[0].panoramaGroundSnapEnabled).toBe(true)
  expect(scene(space('splat', false))[0].characters[0].panoramaGroundSnapEnabled).toBe(false)
})

it('snaps people with their switch on, and in a splat every prop unless the space switch is off', () => {
  const [splat, on, off, box] = scene(space('splat'))
  expect([on, off, box].map((id) => snapsToGround(splat, id))).toEqual([true, false, true])
  const [mesh, mOn, , mBox] = scene(space('mesh'))
  expect([mOn, mBox].map((id) => snapsToGround(mesh, id))).toEqual([true, false])
  const [quiet, qOn] = scene(space('splat', false))
  expect(snapsToGround(quiet, qOn)).toBe(false)
  const [none, nOn] = scene()
  expect(snapsToGround(none, nOn)).toBe(false)
})

it('keeps the height above a splat floor and puts a person on a panorama mesh floor', () => {
  const [splat, on, off, box] = scene(space('splat'))
  const from = (c: Composition) => (id: string) => [...c.characters, ...c.props].find((e) => e.id === id)?.position
  const moves = [on, off, box].map((id, i) => ({ id, position: { x: 2 * i + 5, y: 1.5, z: 0 } }))
  expect(groundMoves(splat, moves, floor, from(splat)).map((m) => m.position!.y)).toEqual([2, 1.5, 2])
  const [mesh, mOn] = scene(space('mesh'))
  expect(groundMoves(mesh, [{ id: mOn, position: { x: 5, y: 1.5, z: 0 } }], floor, from(mesh))[0].position!.y).toBe(0.5)
  expect(groundMoves(splat, moves, () => null, from(splat))).toEqual(moves)
})
