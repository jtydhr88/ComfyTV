import { beforeEach, expect, it, vi } from 'vitest'

import { addCameraFrom, addEmptyHere, addPropHere, applyTransform, copySelection, duplicateSelection, paste, ungroupSelection } from '@/director3d/edit'
import { newComposition } from '@/director3d/model'
import { addCharacter, addProp, groupEntities } from '@/director3d/ops'
import { scene, useDirector } from '@/director3d/store'

vi.mock('@/director3d/host/i18n', () => ({ t: (key: string) => key }))

let members: string[] = []
let group = ''

beforeEach(() => {
  const [a, ida] = addCharacter(newComposition('Main'), 'mannequin', { x: 0, y: 0, z: 0 })
  const [b, idb] = addProp(a, 'mesh_cube', { x: 2, y: 0, z: 0 })
  const [c, g] = groupEntities(b, [{ kind: 'character', id: ida }, { kind: 'prop', id: idb }])!
  members = [ida, idb]
  group = g
  useDirector.getState().open('node', c)
  useDirector.getState().select([group])
})

it('copies what the original copies: the selected people, or else the camera or prop that leads the selection', () => {
  copySelection()
  paste(null)
  expect(scene().characters).toHaveLength(1)
  expect(scene().props.map((p) => p.position.x)).toEqual([2, 2.5])
  expect(useDirector.getState()).toMatchObject({ selected: [scene().props[1].id], toast: 'd3.pasted.prop' })
  const [c, other] = addCharacter(scene(), 'female', { x: 3, y: 0, z: 1 })
  useDirector.getState().commit(c)
  useDirector.getState().select([members[0], other])
  copySelection()
  paste({ x: -1, y: 0, z: 4 })
  const copies = scene().characters.slice(2)
  expect(copies.map((e) => [e.label, e.position])).toEqual([['d3.copyLabel', { x: -1, y: 0, z: 4 }], ['d3.copyLabel', { x: -1, y: 0, z: 4 }]])
  expect(useDirector.getState().selected).toEqual([copies[1].id])
})

it('duplicates the members of a selected group, the last copy taking the selection', () => {
  duplicateSelection()
  expect(scene().characters).toHaveLength(2)
  expect(scene().props).toHaveLength(2)
  expect(useDirector.getState().selected).toEqual([scene().props[1].id])
})

it('writes a uniform gizmo scale of a character into its uniform scale, clamped to 0.1-10', () => {
  const id = members[0]
  const s = scene().characters[0].scale
  applyTransform([{ id, scale: { x: s.x * 2, y: s.y * 2, z: s.z * 2 }, uniform: true }], false)
  expect(scene().characters[0].uniformScale).toBe(2)
  expect(scene().characters[0].scale).toEqual(s)
  applyTransform([{ id, scale: { x: s.x * 40, y: s.y * 40, z: s.z * 40 }, uniform: true }], false)
  expect(scene().characters[0].uniformScale).toBe(10)
})

it('selects the former members after ungrouping', () => {
  ungroupSelection()
  expect(scene().characterGroups).toEqual([])
  expect(useDirector.getState().selected).toEqual(members)
})

it('adds props at the origin and an empty object at the look-at height with the move tool, as the original does', () => {
  useDirector.getState().setMode('rotate')
  addPropHere('car')
  expect(scene().props.at(-1)!.position).toEqual({ x: 0, y: 0, z: 0 })
  addEmptyHere()
  expect(scene().emptyObjects[0].position).toEqual({ x: 0, y: 1.2, z: 0 })
  expect(useDirector.getState()).toMatchObject({ mode: 'translate', selected: [scene().emptyObjects[0].id] })
})

it('a new camera becomes the active camera and stays selected', () => {
  addCameraFrom({ position: { x: 0, y: 1, z: 5 } })
  const id = scene().cameras[1].id
  expect(useDirector.getState()).toMatchObject({ activeCamera: id, selected: [id] })
})
