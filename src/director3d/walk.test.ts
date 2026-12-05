import { describe, expect, it, vi } from 'vitest'

import type { DirectorEngine } from '@/director3d/engine'
import { gaitAngles, gaitSway } from '@/director3d/gait'
import { newComposition, vec } from '@/director3d/model'
import { addCharacter, groupEntities } from '@/director3d/ops'
import { scene, useDirector } from '@/director3d/store'
import { heading, walkDir, walkDown, walkStep, walkUp } from '@/director3d/walk'

const key = (key: string, code = '') => walkDir({ key, code, ctrlKey: false, metaKey: false })

describe('walking with the arrow keys', () => {
  it('reads arrows and the number pad, but not with Ctrl', () => {
    expect(key('ArrowUp')).toBe('forward')
    expect(key('4', 'Numpad4')).toBe('left')
    expect(walkDir({ key: 'ArrowUp', code: '', ctrlKey: true, metaKey: false })).toBeNull()
  })

  it('heads where the view looks, with right and left across it', () => {
    const eye = { x: 0, y: 5, z: 10 }
    const target = { x: 0, y: 0, z: 0 }
    expect(heading(['forward'], eye, target)).toEqual({ x: 0, z: -1 })
    expect(heading(['right'], eye, target)).toEqual({ x: 1, z: 0 })
    expect(heading(['forward', 'backward'], eye, target)).toBeNull()
  })

  it('walks a selected group while the key is held and keeps the walk as one undo step', () => {
    const [one, a] = addCharacter(newComposition('Main'), 'mannequin', { x: 0, y: 0, z: 0 })
    const [two, b] = addCharacter(one, 'mannequin', { x: 2, y: 0, z: 0 })
    const [c, group] = groupEntities(two, [{ kind: 'character', id: a }, { kind: 'character', id: b }])!
    const frameHooks = new Set<(dt: number) => void>()
    const engine = { frameHooks, gizmo: { dragging: false }, viewCamera: () => ({ position: { x: 0, y: 5, z: 10 }, lookAt: vec(), fov: 50 }), groundAt: () => null, setPose: () => {} }
    useDirector.getState().open('n', c)
    useDirector.setState({ engine: engine as unknown as DirectorEngine, selected: [group] })
    walkDown('forward', { shiftKey: false, altKey: false })
    for (const hook of frameHooks) { hook(0.05); hook(0.05) }
    walkUp('forward')
    expect(frameHooks.size).toBe(0)
    const step = 2 * 0.19 * c.characters[0].scale.y
    for (const e of scene().characters) expect(e.position.z).toBeCloseTo(-step, 2)
    expect(useDirector.getState().past).toHaveLength(1)
    expect(useDirector.getState().dragging).toBe(false)
    useDirector.setState({ engine: null })
  })

  it('eases the walker into the gait over 180 ms with the body bobbing, and stands it back in its pose on release', () => {
    const [c, a] = addCharacter(newComposition('Main'), 'mannequin', { x: 0, y: 0, z: 0 })
    const frameHooks = new Set<(dt: number) => void>()
    const setPose = vi.fn<DirectorEngine['setPose']>()
    const engine = { frameHooks, gizmo: { dragging: false }, viewCamera: () => ({ position: { x: 0, y: 5, z: 10 }, lookAt: vec(), fov: 50 }), groundAt: () => null, setPose }
    useDirector.getState().open('n', c)
    useDirector.setState({ engine: engine as unknown as DirectorEngine, selected: [a] })
    const clock = vi.spyOn(performance, 'now').mockReturnValue(1000)
    walkDown('forward', { shiftKey: false, altKey: false })
    const own = c.characters[0].jointAngles
    clock.mockReturnValue(1090)
    for (const hook of frameHooks) hook(0.016)
    const [id, half, sway] = setPose.mock.lastCall!
    expect(id).toBe(a)
    expect(half.r_leg.raise).toBeCloseTo((own.r_leg.raise + gaitAngles(1.09).r_leg.raise) / 2)
    expect(sway).toEqual(gaitSway(1.09))
    clock.mockReturnValue(1300)
    for (const hook of frameHooks) hook(0.016)
    expect(setPose.mock.lastCall![1]).toEqual(gaitAngles(1.3))
    walkUp(null)
    expect(setPose.mock.lastCall).toEqual([a, own])
    clock.mockRestore()
    useDirector.setState({ engine: null })
  })

  it('moves unlocked people only, turned to face the way they go', () => {
    const [one, a] = addCharacter(newComposition('Main'), 'mannequin', { x: 0, y: 0, z: 0 })
    const [two, b] = addCharacter(one, 'mannequin', { x: 2, y: 0, z: 0 }, 0, { locked: true })
    const c = { ...two, characters: two.characters.map((e) => (e.id === a ? { ...e, scale: { x: 1, y: 1, z: 1 } } : e)) }
    const changes = walkStep(c, [a, b], { x: 1, z: 0 }, 3.8, 0.05)
    expect(changes).toHaveLength(1)
    expect(changes[0].position).toEqual({ x: 0.19, y: 0, z: 0 })
    expect(changes[0].rotation?.y).toBe(90)
  })
})
