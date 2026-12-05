import { describe, expect, it } from 'vitest'

import { compile } from '@/director3d/agent/compile'
import { validate } from '@/director3d/agent/validate'
import { newComposition } from '@/director3d/model'
import { POSES, waveAngles } from '@/director3d/presets'
import { sampleComposition } from '@/director3d/timeline'
import { clipped } from '@/director3d/testClips'

describe('pose presets', () => {
  it('sits with the arms resting forward and the elbows bent at a right angle', () => {
    expect(POSES.sit.torso.bend).toBe(5)
    expect([POSES.sit.l_arm, POSES.sit.r_arm]).toEqual([{ raise: 0, straddle: 8, turn: 6 }, { raise: 0, straddle: 15, turn: 16 }])
    expect([POSES.sit.l_elbow.bend, POSES.sit.r_elbow.bend]).toEqual([80, 80])
  })

  it('holds the right hand up beside the head for the wave pose', () => {
    expect(POSES.wave.r_arm).toEqual({ raise: 62, straddle: -10, turn: 90 })
    expect(POSES.wave.r_elbow.bend).toBe(94)
    expect(POSES.wave.head).toEqual({ nod: -5, turn: 15, tilt: 5 })
  })
})

describe('wave motion', () => {
  it('swings the raised right arm one and a half times a second', () => {
    expect(waveAngles(0).r_arm).toEqual({ raise: 112, straddle: -16, turn: 8 })
    expect(waveAngles(0).r_elbow.bend).toBe(58)
    const top = waveAngles(1 / 6)
    expect(top.r_arm.raise).toBeCloseTo(122)
    expect(top.r_elbow.bend).toBeCloseTo(76)
    expect(top.torso.tilt).toBeCloseTo(1.8)
    expect(top.l_arm).toEqual({ raise: -8, straddle: 7, turn: 0 })
    expect(waveAngles(2 / 3).r_arm.raise).toBeCloseTo(112)
  })

  it('poses a character from the clip start to the end of the timeline', () => {
    const base = compile(validate({ commands: [{ op: 'add_character', ref: 'hero', at: { x: 0, z: 0.5 } }] }), newComposition('Main'), {}).composition
    const c = clipped(base, base.characters[0].id, 'wave', 2)
    expect(sampleComposition(c, 1).characters[0].jointAngles.r_arm.raise).not.toBeGreaterThan(90)
    for (const t of [2, 3.1, c.animation.duration]) expect(sampleComposition(c, t).characters[0].jointAngles.r_arm.raise).toBeGreaterThanOrEqual(102)
  })
})
