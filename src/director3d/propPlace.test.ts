import { describe, expect, it, vi } from 'vitest'

import { newComposition, vec } from '@/director3d/model'
import { addCamera, addCharacter, addCrowd, addEmptyObject, addProp, clearOfLights, groupEntities } from '@/director3d/ops'

vi.mock('@/director3d/host/i18n', () => ({ t: (key: string) => key }))

describe('things added by hand', () => {
  it('are named as the original names them, from how many of the kind there are', () => {
    let c = newComposition('Camera')
    c = addProp(c, 'sofa')[0]
    c = addProp(c, 'sofa')[0]
    c = addProp(c, 'round_table')[0]
    c = { ...c, props: c.props.map((p, i) => (i === 0 ? { ...p, label: 'mine' } : p)) }
    c = addProp(c, 'sofa')[0]
    expect(c.props.map((p) => p.label)).toEqual(['mine', 'd3.propNumbered', 'd3.propNumbered', 'd3.propNumbered'])
    c = addCharacter(addCharacter(c, 'mannequin')[0], 'female')[0]
    expect(c.characters.map((e) => e.label)).toEqual(['d3.characterLabel', 'd3.characterLabel'])
    c = addCamera(addEmptyObject(c)[0])[0]
    expect([c.cameras[1].label, c.emptyObjects[0].label]).toEqual(['d3.cameraLabel', 'd3.emptyLabel'])
    const [grouped] = groupEntities(c, c.characters.map((e) => ({ kind: 'character', id: e.id })))!
    expect(grouped.characterGroups[0].label).toBe('d3.groupLabel')
  })

  it('come in at the origin, a crowd centred on it with each person turned their own way', () => {
    expect(addProp(newComposition('Camera'), 'car')[0].props[0].position).toEqual(vec())
    const [c] = addCrowd(newComposition('Camera'), 1, 3, 1.2, (p) => p.x * 10)
    expect(c.characters.map((e) => [e.position.x, e.rotation.y])).toEqual([[-1.2, -12], [0, 0], [1.2, 12]])
    expect(c.characterGroups[0].label).toBe('d3.crowdLine')
  })

  it('keep a new light clear of the other lights only', () => {
    let c = addCharacter(newComposition('Camera'), 'mannequin', vec())[0]
    c = addProp(c, 'sofa', vec())[0]
    expect(clearOfLights(c, vec())).toEqual(vec())
    c = addProp(c, 'light_point', vec())[0]
    const next = clearOfLights(c, vec())
    expect(Math.hypot(next.x, next.z)).toBeGreaterThanOrEqual(1.2)
  })
})
