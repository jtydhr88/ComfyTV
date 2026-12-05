import { describe, expect, it } from 'vitest'

import { DirectorError, validate } from '@/director3d/agent/validate'

const one = (command: Record<string, unknown>) => validate({ commands: [command] }).commands[0]

const code = (fn: () => unknown) => {
  try {
    fn()
  } catch (e) {
    return e instanceof DirectorError ? [e.code, e.commandIndex] : ['other']
  }
  return null
}

describe('validate', () => {
  it('rejects non objects and unknown arguments', () => {
    expect(code(() => validate([]))).toEqual(['invalid_arguments', undefined])
    expect(code(() => validate({ commands: [{ op: 'read' }], extra: 1 }))).toEqual(['invalid_arguments', undefined])
  })

  it('requires 1 to 50 commands', () => {
    expect(code(() => validate({ commands: [] }))).toEqual(['invalid_command_count', undefined])
    expect(code(() => validate({ commands: Array.from({ length: 51 }, () => ({ op: 'read' })) }))).toEqual(['invalid_command_count', undefined])
  })

  it('trims the base revision and keeps the target node', () => {
    expect(validate({ commands: [{ op: 'read' }], base_revision: ' r1 ', target_node: 'n1' })).toMatchObject({ base_revision: 'r1', target_node: 'n1' })
  })

  it('defaults a character body and validates placement', () => {
    expect(one({ op: 'add_character', ref: '小明', at: { x: 0.5, z: 0.2 } })).toMatchObject({ body: 'mannequin', at: { x: 0.5, z: 0.2 } })
    expect(code(() => one({ op: 'add_character', ref: 'a', at: { x: 2, z: 0 } }))).toEqual(['invalid_command', 0])
    expect(code(() => one({ op: 'add_character', ref: 'a' }))).toEqual(['invalid_command', 0])
  })

  it('requires short refs without spaces for new objects', () => {
    expect(code(() => one({ op: 'add_empty_object', ref: 'two words', at: { x: 0, z: 0 } }))).toEqual(['invalid_command', 0])
    expect(code(() => one({ op: 'add_empty_object', ref: '1abc', at: { x: 0, z: 0 } }))).toEqual(['invalid_command', 0])
  })

  it('rejects fields that do not belong to the op', () => {
    expect(code(() => one({ op: 'remove', ref: 'a', fov: 40 }))).toEqual(['invalid_command', 0])
    expect(code(() => one({ op: 'remove', ref: 'a', bogus: 1 }))).toEqual(['invalid_command', 0])
  })

  it('ties image_ref to image boards', () => {
    expect(one({ op: 'add_prop', ref: 'b', asset: 'image_board', image_ref: 'img', at: { x: 0, z: 0.5 } })).toMatchObject({ image_ref: 'img' })
    expect(code(() => one({ op: 'add_prop', ref: 'b', asset: 'image_board', at: { x: 0, z: 0.5 } }))).toEqual(['invalid_command', 0])
    expect(code(() => one({ op: 'add_prop', ref: 'b', asset: 'chair', image_ref: 'img', at: { x: 0, z: 0.5 } }))).toEqual(['invalid_command', 0])
  })

  it('needs a semantic field on update', () => {
    expect(code(() => one({ op: 'update', ref: 'a' }))).toEqual(['invalid_command', 0])
    expect(one({ op: 'update', ref: 'a', color: '#00FF00' }).color).toBe('#00FF00')
    expect(code(() => one({ op: 'update', ref: 'a', color: 'green' }))).toEqual(['invalid_command', 0])
  })

  it('checks keyframes per kind', () => {
    expect(one({ op: 'animate_character', ref: 'a', keyframes: [{ at_sec: 0, pose: 'walk' }], walk_cycle: true }).keyframes).toEqual([{ at_sec: 0, at: undefined, facing: undefined, pose: 'walk' }])
    expect(code(() => one({ op: 'animate_character', ref: 'a', keyframes: [{ at_sec: 0, fov: 40 }] }))).toEqual(['invalid_command', 0])
    expect(code(() => one({ op: 'animate_character', ref: 'a', keyframes: [{ at_sec: 20, pose: 'walk' }] }))).toEqual(['invalid_command', 0])
    expect(code(() => one({ op: 'animate_camera', ref: 'c' }))).toEqual(['invalid_command', 0])
  })

  it('validates camera moves', () => {
    expect(one({ op: 'animate_camera', ref: 'c', moves: [{ from_sec: 0, to_sec: 3, preset: 'orbit' }] }).moves).toEqual([{ from_sec: 0, to_sec: 3, preset: 'orbit', follow: undefined }])
    expect(code(() => one({ op: 'animate_camera', ref: 'c', moves: [{ from_sec: 3, to_sec: 3, preset: 'orbit' }] }))).toEqual(['invalid_command', 0])
  })

  it('fills capture and record defaults and keeps them last', () => {
    expect(one({ op: 'capture' })).toMatchObject({ views: 'current', aspect_ratio: '16:9' })
    expect(one({ op: 'record' })).toMatchObject({ aspect_ratio: '16:9', resolution: '720p' })
    expect(code(() => validate({ commands: [{ op: 'capture' }, { op: 'read' }] }))).toEqual(['output_order', 1])
  })

  it('reports the failing command index', () => {
    expect(code(() => validate({ commands: [{ op: 'read' }, { op: 'set_duration', seconds: 30 }] }))).toEqual(['invalid_command', 1])
  })
})
