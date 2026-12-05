import { describe, expect, it } from 'vitest'

import { GAIT_PERIOD, gaitAngles, motionAngles } from '@/director3d/gait'
import { DEFAULT_JOINT_ANGLES, newComposition, type CharacterTrack, type Composition, type JointAngles, type Vec3 } from '@/director3d/model'
import { addCharacter, groupEntities } from '@/director3d/ops'
import { sampleComposition } from '@/director3d/timeline'
import { clipped } from '@/director3d/testClips'

const flat = (a: JointAngles) => Object.values(a).flatMap((j) => Object.values(j as Record<string, number>))
const gap = (a: JointAngles, b: JointAngles) => Math.max(...flat(a).map((v, i) => Math.abs(v - flat(b)[i])))

function walker(keys: [number, Vec3][], autoWalk = true): Composition {
  const [c, id] = addCharacter(newComposition('Main'), 'mannequin', { x: 0, y: 0, z: 0 })
  const track: CharacterTrack = {
    id: 't', targetId: id, poseKeyframes: [], motionClips: [], autoWalk, interpolation: 'linear', transformKeyframes: keys.map(([time, position]) => ({ time, position })),
  }
  return { ...c, animation: { ...c.animation, characterTracks: [track] } }
}

const at = (c: Composition, t: number) => sampleComposition(c, t).characters[0].jointAngles

describe('walk gait', () => {
  it('stands upright at phase 0: only the slight forward lean and the bent elbows of the walk', () => {
    const a = gaitAngles(0)
    expect(gap({ ...a, body: DEFAULT_JOINT_ANGLES.body, l_elbow: DEFAULT_JOINT_ANGLES.l_elbow, r_elbow: DEFAULT_JOINT_ANGLES.r_elbow }, DEFAULT_JOINT_ANGLES)).toBeCloseTo(0)
    expect(a.body.bend).toBeCloseTo(1.5)
    expect([a.l_elbow.bend, a.r_elbow.bend]).toEqual([23, 23])
  })

  it('swings the right leg and the left arm forward at a quarter stride, and the other pair at three quarters', () => {
    const a = gaitAngles(GAIT_PERIOD / 4)
    expect([a.r_leg.raise, a.l_leg.raise, a.r_knee.bend, a.l_knee.bend]).toEqual([24, -24, 28, 4].map((v) => expect.closeTo(v)))
    expect([a.l_arm.raise, a.r_arm.raise, a.l_elbow.bend, a.r_elbow.bend]).toEqual([15, -25, 28, 23].map((v) => expect.closeTo(v)))
    expect([a.body.bend, a.body.tilt, a.torso.turn, a.torso.tilt]).toEqual([2.7, 1.1, -2.8, -0.8].map((v) => expect.closeTo(v)))
    const b = gaitAngles((3 * GAIT_PERIOD) / 4)
    expect([b.r_leg.raise, b.l_leg.raise, b.r_knee.bend, b.l_knee.bend]).toEqual([-24, 24, 4, 28].map((v) => expect.closeTo(v)))
  })

  it('repeats every 0.6 s, runs the same stride 1.55 times as fast, and moves smoothly', () => {
    expect(GAIT_PERIOD).toBeCloseTo(0.598, 3)
    expect(gap(gaitAngles(GAIT_PERIOD + 0.1), gaitAngles(0.1))).toBeCloseTo(0)
    expect(gap(motionAngles('run', 0.3), gaitAngles(0.3 * 1.55))).toBeCloseTo(0)
    expect(gap(motionAngles('run', 0), motionAngles('walk', 0))).toBe(0)
    for (let t = 0; t < GAIT_PERIOD; t += 0.01) expect(gap(motionAngles('run', t), motionAngles('run', t + 0.001))).toBeLessThan(0.5)
  })
})

describe('auto walk on the timeline', () => {
  const c = walker([[0, { x: 0, y: 0, z: 0 }], [8, { x: 0, y: 0, z: 8 }]])
  const own = c.characters[0].jointAngles

  it('plays the gait on the timeline clock while the character moves, upright on the first frame', () => {
    expect(gap(at(c, 0), gaitAngles(0))).toBe(0)
    expect(at(c, GAIT_PERIOD / 4).r_leg.raise).toBeCloseTo(24)
    expect(gap(at(c, 5), gaitAngles(5))).toBe(0)
  })

  it('stands in its own pose once it stops after the last key, and never walks in place or with auto walk off', () => {
    expect(gap(at(c, 8), gaitAngles(8))).toBe(0)
    expect(at(c, 8.1)).toBe(own)
    expect(at(walker([[0, { x: 1, y: 0, z: 1 }], [8, { x: 1, y: 0, z: 1 }]]), 4)).toEqual(own)
    expect(at(walker([[0, { x: 0, y: 0, z: 0 }], [8, { x: 0, y: 0, z: 8 }]], false), 4)).toEqual(own)
  })

  it('walks the members of a moving group that have no track of their own', () => {
    const [one, a] = addCharacter(newComposition('Main'), 'mannequin', { x: 0, y: 0, z: 0 })
    const [two, b] = addCharacter(one, 'mannequin', { x: 2, y: 0, z: 0 })
    const [g, group] = groupEntities(two, [{ kind: 'character', id: a }, { kind: 'character', id: b }])!
    const gt = { id: 'g', targetId: group, interpolation: 'linear' as const, keyframes: [{ time: 0, position: { x: 1, y: 0, z: 0 } }, { time: 4, position: { x: 1, y: 0, z: 4 } }] }
    const still: CharacterTrack = { id: 't', targetId: b, poseKeyframes: [], motionClips: [], autoWalk: true, interpolation: 'linear', transformKeyframes: [] }
    const c2 = { ...g, animation: { ...g.animation, groupTracks: [gt], characterTracks: [still] } }
    const [ma, mb] = sampleComposition(c2, 1).characters
    expect(gap(ma.jointAngles, gaitAngles(1))).toBe(0)
    expect(mb.jointAngles).toBe(g.characters[1].jointAngles)
  })
})

describe('walk and run clips', () => {
  it('play the gait from an upright first frame at the clip start, the run 1.55 times as fast and as far as the walk swings', () => {
    const base = walker([])
    const id = base.characters[0].id
    const c = clipped(clipped(base, id, 'run', 3), id, 'walk', 1)
    expect(at(c, 0.5)).toEqual(base.characters[0].jointAngles)
    expect(gap(at(c, 1), gaitAngles(0))).toBe(0)
    expect(at(c, 1 + GAIT_PERIOD / 4).r_leg.raise).toBeCloseTo(24)
    expect(gap(at(c, 3), gaitAngles(2))).toBe(0)
    expect(gap(at(c, 3.0001), gaitAngles(0))).toBeLessThan(0.1)
    expect(at(c, 3 + GAIT_PERIOD / 1.55 / 4).r_leg.raise).toBeCloseTo(24)
    const legs = Array.from({ length: 60 }, (_, i) => at(c, 3 + i / 60)).flatMap((a) => [a.l_leg.raise, a.r_leg.raise, a.l_knee.bend, a.r_knee.bend])
    expect(Math.max(...legs.map(Math.abs))).toBeLessThanOrEqual(28)
  })

  it('plays the first clip that holds the time when two overlap', () => {
    const base = walker([])
    const tr = base.animation.characterTracks[0]
    const motionClips = [{ id: 'a', motion: 'wave' as const, start: 0, end: 3 }, { id: 'b', motion: 'walk' as const, start: 1, end: 2 }]
    const c = { ...base, animation: { ...base.animation, characterTracks: [{ ...tr, motionClips }] } }
    expect(at(c, 1.5).r_arm.raise).toBeGreaterThan(100)
  })

  it('speed the stride up with the clip rate', () => {
    const base = walker([])
    const c = clipped(base, base.characters[0].id, 'walk', 0)
    const tr = c.animation.characterTracks[0]
    const fast = { ...c, animation: { ...c.animation, characterTracks: [{ ...tr, motionClips: tr.motionClips.map((m) => ({ ...m, speed: 2 })) }] } }
    expect(gap(at(fast, 0.3), gaitAngles(0.6))).toBe(0)
  })
})
