import { beforeEach, describe, expect, it, vi } from 'vitest'

import { MAIN_CAMERA_ID, MAIN_CAMERA_TRACK_ID, newComposition, type Composition } from '@/director3d/model'
import { compile, type Media } from '@/director3d/agent/compile'
import { DirectorError, validate } from '@/director3d/agent/validate'

vi.mock('@/director3d/host/i18n', () => ({ t: (key: string) => key }))

let serial = 0
vi.mock('@/director3d/host/id', () => ({ shortId: () => `${String(++serial).padStart(6, '0')}abcdef` }))

const MEDIA: Record<string, Media> = {
  poster: { mediaType: 'image', url: '/view?filename=poster.png' },
  sky: { mediaType: 'image', url: '/view?filename=sky.png' },
  take: { mediaType: 'video', url: '/view?filename=take.mp4' },
}

const run = (commands: Record<string, unknown>[], base: Composition = newComposition('Main')) => compile(validate({ commands }), base, MEDIA)

const code = (fn: () => unknown) => {
  try {
    fn()
  } catch (e) {
    return e instanceof DirectorError ? [e.code, e.commandIndex] : ['other', String(e)]
  }
  return null
}

const CAST = [
  { op: 'add_character', ref: 'hero', at: { x: 0.25, z: 0.5 }, pose: 'stand' },
  { op: 'add_character', ref: 'friend', at: { x: 0.75, z: 0.5 }, facing: 'left', body: 'wolf', scale: 1.2, color: '#112233' },
]

beforeEach(() => {
  serial = 0
})

describe('compile: scene commands', () => {
  it('builds characters, props, cameras, empties and groups', () => {
    const out = run([
      ...CAST,
      { op: 'add_prop', ref: 'seat', asset: 'chair', at: { x: 0.5, z: 0.25 }, rotation_deg: 90 },
      { op: 'add_prop', ref: 'board', asset: 'image_board', at: { x: -0.5, z: 0 }, image_ref: 'poster' },
      { op: 'add_empty_object', ref: 'mark', at: { x: 0, z: 0 } },
      { op: 'add_group', ref: 'pair', members: ['hero', 'friend'] },
      { op: 'add_camera', ref: 'wide', shot_size: 'full', angle: 'bird_eye', side: 'left', look_at: 'pair' },
      { op: 'add_camera', ref: 'detail', shot_size: 'closeup', look_at: 'seat', fov: 30 },
      { op: 'set_environment', sky_color: '#203040', panorama_ref: 'sky' },
      { op: 'set_duration', seconds: 8 },
    ])
    expect(out).toMatchSnapshot()
    expect(out.hasSceneMutations).toBe(true)
    expect(Object.keys(out.refIds)).toEqual(['hero', 'friend', 'seat', 'board', 'mark', 'pair', 'wide', 'detail'])
  })

  it('places a camera at any azimuth around its subject', () => {
    const out = run([...CAST, { op: 'add_camera', ref: 'diag', shot_size: 'medium', azimuth_deg: 45, look_at: 'hero' }])
    const cam = out.composition.cameras.find((c) => c.label === 'diag')!
    const dx = cam.position.x - cam.lookAt.x
    const dz = cam.position.z - cam.lookAt.z
    expect(dx).toBeGreaterThan(0)
    expect(dx).toBeCloseTo(dz, 2)
    expect(code(() => run([...CAST, { op: 'add_camera', ref: 'x', side: 'front', azimuth_deg: 10 }]))).toEqual(['invalid_command', 2])
    expect(code(() => run([...CAST, { op: 'add_camera', ref: 'x', azimuth_deg: 200 }]))).toEqual(['invalid_command', 2])
  })

  it('keeps an over-the-shoulder camera in place when it is updated again and again', () => {
    const add = { op: 'add_camera', ref: 'ots', shot_size: 'full', angle: 'over_shoulder', azimuth_deg: 30, look_at: 'hero' }
    const placed = (cmds: Record<string, unknown>[]) => run([...CAST, add, ...cmds]).composition.cameras.find((c) => c.label === 'ots')!.position
    const first = placed([])
    expect(placed([1, 2, 3, 4].map(() => ({ op: 'update', ref: 'ots', angle: 'over_shoulder' })))).toEqual(first)
    expect(placed([1, 2, 3, 4].map(() => ({ op: 'update', ref: 'ots', shot_size: 'full' })))).toEqual(first)
    const close = run([...CAST, { ...add, shot_size: 'close' }]).composition.cameras.find((c) => c.label === 'ots')!.position
    expect(placed([{ op: 'update', ref: 'ots', shot_size: 'close' }])).toEqual(close)
  })

  it('leaves the given composition untouched', () => {
    const base = newComposition('Main')
    const before = JSON.stringify(base)
    run(CAST, base)
    expect(JSON.stringify(base)).toBe(before)
  })

  it('updates each kind of entity', () => {
    const base = run([
      ...CAST,
      { op: 'add_prop', ref: 'box', asset: 'cube', at: { x: 0, z: 0 } },
      { op: 'add_empty_object', ref: 'mark', at: { x: 0, z: 0 } },
      { op: 'add_character', ref: 'extra', at: { x: -0.75, z: 0.25 } },
      { op: 'add_group', ref: 'pair', members: ['hero', 'friend'] },
      { op: 'add_camera', ref: 'wide', shot_size: 'long' },
    ]).composition
    const out = run(
      [
        { op: 'update', ref: 'hero', at: { x: -0.25, z: 0.75 }, facing: 'away', pose: 'sit', body: 'child', scale: 0.9, color: '#abcdef' },
        { op: 'update', ref: 'box', asset: 'image_board', image_ref: 'poster', rotation_deg: 45, scale: 2 },
        { op: 'update', ref: 'mark', at: { x: 1, z: 1 } },
        { op: 'update', ref: 'pair', members: ['hero', 'extra'] },
        { op: 'update', ref: 'wide', shot_size: 'close', angle: 'over_shoulder', side: 'back', look_at: 'hero' },
        { op: 'update', ref: MAIN_CAMERA_ID, fov: 28 },
      ],
      base,
    )
    expect(out.composition).toMatchSnapshot()
    expect(out.refIds).toEqual({})
  })

  it('removes entities with their groups and tracks', () => {
    const base = run([
      ...CAST,
      { op: 'add_group', ref: 'pair', members: ['hero', 'friend'] },
      { op: 'animate_character', ref: 'hero', keyframes: [{ at_sec: 0, at: { x: 0, z: 0 } }, { at_sec: 4, at: { x: 0.5, z: 0.5 } }] },
    ]).composition
    const out = run([{ op: 'remove', ref: 'hero' }], base)
    expect(out.composition.characters.map((c) => c.label)).toEqual(['friend'])
    expect(out.composition.animation.characterTracks).toEqual([])
    expect(out.composition).toMatchSnapshot()
  })

  it('plans captures and recordings without touching the scene', () => {
    const out = run([
      { op: 'read' },
      { op: 'capture', views: 'current', aspect_ratio: '16:9' },
      { op: 'record', aspect_ratio: '16:9', resolution: '720p', continue_from: 'take' },
    ])
    expect(out.hasSceneMutations).toBe(false)
    expect(out.outputPlans).toMatchSnapshot()
    expect(out.outputPlans[0]).toMatchObject({ op: 'capture', commandIndex: 1, cameraId: MAIN_CAMERA_ID })
  })
})

describe('compile: references', () => {
  it('resolves labels, ids and decorated names', () => {
    const base = run(CAST).composition
    const id = base.characters[0].id
    const out = run(
      [
        { op: 'update', ref: id, pose: 'sit' },
        { op: 'update', ref: `hero (id: ${id})`, scale: 1.5 },
        { op: 'update', ref: '@friend', scale: 0.5 },
      ],
      base,
    )
    expect(out.composition.characters.map((c) => [c.pose, c.uniformScale])).toEqual([['sit', 1.5], ['stand', 0.5]])
  })

  it('reports reference problems with the command index', () => {
    const base = run([...CAST, { op: 'add_character', ref: 'twin', at: { x: 0, z: 0 } }]).composition
    base.characters[2].label = 'hero'
    expect(code(() => run([{ op: 'update', ref: 'nobody', scale: 2 }], base))).toEqual(['unknown_ref', 0])
    expect(code(() => run([{ op: 'update', ref: 'hero', scale: 2 }], base))).toEqual(['unknown_ref', 0])
    const twice = [{ op: 'read' }, { op: 'add_character', ref: 'friend', at: { x: 0, z: 0 } }, { op: 'add_prop', ref: 'friend', asset: 'rock', at: { x: 0, z: 0 } }]
    expect(code(() => run(twice))).toEqual(['duplicate_ref', 2])
    expect(code(() => run([{ op: 'add_character', ref: 'tmp', at: { x: 0, z: 0 } }, { op: 'remove', ref: 'tmp' }, { op: 'update', ref: 'tmp', scale: 2 }]))).toEqual(['removed_ref', 2])
    expect(code(() => run([{ op: 'remove', ref: 'friend' }, { op: 'update', ref: 'friend', scale: 2 }], base))).toEqual(['unknown_ref', 1])
    expect(code(() => run([{ op: 'update', ref: 'friend', fov: 30 }], base))).toEqual(['wrong_ref_type', 0])
    expect(code(() => run([{ op: 'capture', ref: 'friend', views: 'current', aspect_ratio: '16:9' }], base))).toEqual(['wrong_ref_type', 0])
    expect(code(() => run([{ op: 'remove', ref: MAIN_CAMERA_ID }]))).toEqual(['protected_entity', 0])
  })

  it('checks canvas media and group membership', () => {
    const base = run([...CAST, { op: 'add_group', ref: 'pair', members: ['hero', 'friend'] }, { op: 'add_prop', ref: 'box', asset: 'cube', at: { x: -1, z: 1 } }]).composition
    expect(code(() => run([{ op: 'add_prop', ref: 'b', asset: 'image_board', at: { x: 0, z: 0 }, image_ref: 'missing' }]))).toEqual(['external_ref_not_found', 0])
    expect(code(() => run([{ op: 'add_prop', ref: 'b', asset: 'image_board', at: { x: 0, z: 0 }, image_ref: 'take' }]))).toEqual(['external_ref_wrong_type', 0])
    expect(code(() => run([{ op: 'update', ref: 'box', asset: 'image_board' }], base))).toEqual(['invalid_command', 0])
    expect(code(() => run([{ op: 'add_group', ref: 'again', members: ['hero', 'box'] }], base))).toEqual(['invalid_command', 0])
    const kept = run([{ op: 'update', ref: 'pair', members: ['hero', 'box'] }], base).composition.characterGroups
    expect(kept).toHaveLength(1)
    expect(kept[0].members.map((m) => m.kind)).toEqual(['character', 'prop'])
  })
})

describe('compile: animation', () => {
  it('writes character tracks with poses, paths and walk cycles', () => {
    const out = run([
      ...CAST,
      { op: 'set_duration', seconds: 6 },
      {
        op: 'animate_character',
        ref: 'hero',
        keyframes: [{ at_sec: 0, at: { x: 0, z: 0 }, facing: 'camera', pose: 'stand' }, { at_sec: 6, at: { x: 0.5, z: 0.5 }, pose: 'sit' }],
        walk_cycle: true,
      },
      { op: 'animate_character', ref: 'friend', keyframes: [{ at_sec: 1, facing: 'left' }, { at_sec: 5, facing: 'right' }], path: 'ring' },
    ])
    expect(out.composition.animation).toMatchSnapshot()
    const again = run([{ op: 'animate_character', ref: 'hero', keyframes: [{ at_sec: 2, pose: 'sit' }] }], out.composition).composition.animation.characterTracks
    expect(again.map((t) => t.id)).toEqual(out.composition.animation.characterTracks.map((t) => t.id))
    expect(again[0].transformKeyframes).toEqual([])
  })

  it('writes camera keys and preset moves on the main track', () => {
    const out = run([
      ...CAST,
      { op: 'set_duration', seconds: 10 },
      { op: 'animate_character', ref: 'hero', keyframes: [{ at_sec: 0, at: { x: -0.5, z: 0 } }, { at_sec: 10, at: { x: 0.5, z: 0 } }] },
      {
        op: 'animate_camera',
        ref: MAIN_CAMERA_ID,
        keyframes: [{ at_sec: 0, shot_size: 'full', look_at: 'hero' }, { at_sec: 3, shot_size: 'close', angle: 'worm_eye', fov: 40 }],
        moves: [{ preset: 'orbit', from_sec: 3, to_sec: 6 }, { preset: 'push_in', from_sec: 6, to_sec: 10, follow: 'hero' }],
      },
    ])
    const tl = out.composition.animation
    expect(tl.activeCameraTrackId).toBe(MAIN_CAMERA_TRACK_ID)
    expect(tl.cameraTracks).toMatchSnapshot()
  })

  it('puts the moves of a named camera on the main camera track, as the original', () => {
    const out = run([
      ...CAST,
      { op: 'set_duration', seconds: 6 },
      { op: 'add_camera', ref: 'cam1', shot_size: 'medium', look_at: 'hero' },
      { op: 'animate_camera', ref: 'cam1', moves: [{ preset: 'push_in', from_sec: 0, to_sec: 6, follow: 'hero' }] },
    ])
    const { composition: c } = out
    const tl = c.animation
    expect(tl.cameraTracks.map((tr) => [tr.id, tr.targetId])).toEqual([[MAIN_CAMERA_TRACK_ID, MAIN_CAMERA_ID]])
    expect(tl.activeCameraTrackId).toBe(tl.cameraTracks[0].id)
    expect(tl.cameraTracks[0].keyframes.length).toBeGreaterThan(1)
  })

  it('rejects keys past the final duration', () => {
    expect(code(() => run([...CAST, { op: 'set_duration', seconds: 4 }, { op: 'animate_character', ref: 'hero', keyframes: [{ at_sec: 5, pose: 'sit' }] }]))).toEqual(['keyframe_out_of_range', 3])
    const base = run([...CAST, { op: 'set_duration', seconds: 8 }, { op: 'animate_character', ref: 'hero', keyframes: [{ at_sec: 7, pose: 'sit' }] }]).composition
    expect(code(() => run([{ op: 'read' }, { op: 'set_duration', seconds: 3 }], base))).toEqual(['keyframe_out_of_range', 1])
  })
})

describe('compile: placement warnings', () => {
  it('warns about bodies placed into each other, seats and flat props aside', () => {
    const out = run([
      { op: 'add_character', ref: 'a', at: { x: 0, z: 0 } },
      { op: 'add_character', ref: 'b', at: { x: 0.05, z: 0 } },
      { op: 'add_prop', ref: 'rock', asset: 'rock', at: { x: 0, z: 0.05 } },
      { op: 'add_prop', ref: 'seat', asset: 'chair', at: { x: 0, z: 0 } },
      { op: 'add_prop', ref: 'spot', asset: 'area_marker', at: { x: 0, z: 0 } },
    ])
    expect(out.warnings).toMatchSnapshot()
    expect(out.warnings).toHaveLength(3)
  })

  it('stays quiet when nothing was placed or moved', () => {
    const base = run([{ op: 'add_character', ref: 'a', at: { x: 0, z: 0 } }, { op: 'add_character', ref: 'b', at: { x: 0.05, z: 0 } }]).composition
    expect(run([{ op: 'update', ref: 'a', color: '#000000' }], base).warnings).toEqual([])
    expect(run([{ op: 'update', ref: 'a', at: { x: 0.02, z: 0 } }], base).warnings).toHaveLength(1)
  })

  it('refuses SAM reconstruction', () => {
    expect(code(() => compile({ commands: [{ op: 'add_character', ref: 'x', from_ref: 'poster' }] }, newComposition('Main'), MEDIA))).toEqual(['unsupported', 0])
  })
})

describe('compile: seating', () => {
  it('sits a character on a chair, facing its front, and the seat lifts no one standing beside it', () => {
    const out = run([
      { op: 'add_prop', ref: 'seat', asset: 'chair', at: { x: 0.5, z: 0.25 }, rotation_deg: 90 },
      { op: 'add_character', ref: 'kid', body: 'child', sit_on: 'seat' },
      { op: 'add_character', ref: 'host', at: { x: -0.5, z: 0.5 } },
      { op: 'update', ref: 'host', sit_on: 'seat' },
    ]).composition
    const [chair] = out.props
    for (const ch of out.characters) {
      expect(ch.pose).toBe('sit')
      expect([ch.position.x, ch.position.z]).toEqual([chair.position.x, chair.position.z])
      expect(ch.rotation.y).toBe(chair.rotation.y)
    }
    expect(code(() => run([{ op: 'add_prop', ref: 'box', asset: 'cube', at: { x: 0, z: 0 } }, { op: 'add_character', ref: 'a', sit_on: 'box' }]))).toEqual(['invalid_command', 1])
    expect(code(() => run([{ op: 'add_prop', ref: 's', asset: 'chair', at: { x: 0, z: 0 } }, { op: 'add_character', ref: 'a', sit_on: 's', at: { x: 0, z: 0 } }]))).toEqual(['invalid_command', 1])
  })
})
