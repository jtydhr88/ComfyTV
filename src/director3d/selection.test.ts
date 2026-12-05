import { describe, expect, it } from 'vitest'

import { newComposition, type Composition } from '@/director3d/model'
import { addCharacter, addProp, groupEntities } from '@/director3d/ops'
import { expandGroups, pickable, pickSelection } from '@/director3d/selection'

function grouped(): { c: Composition; a: string; b: string; box: string; group: string } {
  let c = newComposition('Main')
  const [withA, a] = addCharacter(c, 'mannequin', { x: 0, y: 0, z: 0 })
  const [withB, b] = addCharacter(withA, 'mannequin', { x: 1, y: 0, z: 0 })
  const [withBox, box] = addProp(withB, 'mesh_cube', { x: 4, y: 0, z: 0 })
  const [next, group] = groupEntities(withBox, [{ kind: 'character', id: a }, { kind: 'character', id: b }])!
  c = next
  return { c, a, b, box, group }
}

describe('picking in the viewport', () => {
  it('selects the whole group on a plain click on a member', () => {
    const { c, a, group } = grouped()
    expect(pickSelection(c, [], a, false)).toEqual([group])
  })

  it('selects an object outside any group alone, and clears on empty space', () => {
    const { c, box, group } = grouped()
    expect(pickSelection(c, [group], box, false)).toEqual([box])
    expect(pickSelection(c, [group], null, false)).toEqual([])
  })

  it('toggles a single member with a modifier, starting from the members of a selected group', () => {
    const { c, a, b, box, group } = grouped()
    expect(pickSelection(c, [group], a, true)).toEqual([b])
    expect(pickSelection(c, [group], box, true)).toEqual([a, b, box])
    expect(pickSelection(c, [box], null, true)).toEqual([box])
  })

  it('leaves locked objects unpickable, and cameras in a camera view', () => {
    const { c, a, box } = grouped()
    const locked = { ...c, props: c.props.map((p) => ({ ...p, locked: true })) }
    const cam = c.cameras[0].id
    expect([pickable(locked, box, false), pickable(locked, a, false)]).toEqual([false, true])
    expect([pickable(c, cam, false), pickable(c, cam, true), pickable(c, a, true)]).toEqual([true, false, true])
  })

  it('expands groups into their members', () => {
    const { c, a, b, box, group } = grouped()
    expect(expandGroups(c, [group, box, a])).toEqual([a, b, box])
  })
})
