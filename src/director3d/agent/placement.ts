import {
  DEFAULT_CAMERA_LOOK_AT, DEFAULT_CAMERA_POSITION, DEFAULT_JOINT_ANGLES, cloneAngles, newCamera,
  type BodyType, type Camera, type Character, type Composition, type EntityKind, type EntityRef, type PoseId, type Vec3,
} from '@/director3d/model'
import { lookAtRotation } from '@/director3d/ops'
import { POSES, bodyPreset } from '@/director3d/presets'
import type { At, Command } from '@/director3d/agent/validate'

export interface Scope {
  c: Composition
  timed: { time: number; index: number }[]
  resolve(ref: string, i: number, kinds?: EntityKind | Set<EntityKind>): EntityRef
}

const DISTANCE: Record<string, number> = { closeup: 1.6, close: 2.6, medium: 4, full: 6, long: 9 }
const SHOT_FOV: Record<string, number> = { closeup: 35, close: 42, medium: 50, full: 55, long: 62 }
const LOOK_KINDS = new Set<EntityKind>(['character', 'prop', 'emptyObject', 'group'])
const ASPECT_16_9 = 16 / 9

export const r3 = (n: number) => {
  const v = Math.round(n * 1000) / 1000
  return Object.is(v, -0) ? 0 : v
}
export const rv = (v: Vec3): Vec3 => ({ x: r3(v.x), y: r3(v.y), z: r3(v.z) })
export const stageToWorld = (a: At): Vec3 => ({ x: r3(4 * a.x), y: 0, z: r3(2 - 4 * a.z) })
export const poseAngles = (pose?: string) => cloneAngles((pose && POSES[pose as PoseId]) || DEFAULT_JOINT_ANGLES)
export const mainCameraPos = (c: Composition) => c.cameras[0]?.position ?? DEFAULT_CAMERA_POSITION

export function facingRotation(p: Vec3, facing: string, camera: Vec3): Vec3 {
  const base = (Math.atan2(camera.x - p.x, camera.z - p.z) * 180) / Math.PI
  let y = (facing === 'camera' ? base : facing === 'away' ? base + 180 : facing === 'left' ? base - 90 : base + 90) % 360
  if (y > 180) y -= 360
  if (y <= -180) y += 360
  return { x: 0, y: r3(y), z: 0 }
}

export function bodyPatch(body: string): Partial<Character> {
  if (body === 'wolf') return { bodyType: 'mannequin', animalType: 'wolf', modelUrl: undefined, modelName: undefined, scale: { x: 1.05, y: 1.05, z: 1.05 } }
  const s = bodyPreset(body as BodyType).scale
  return {
    bodyType: body as BodyType,
    animalType: undefined,
    modelUrl: undefined,
    modelName: undefined,
    samSkinnedMesh: undefined,
    samBoneAdjustments: undefined,
    poseSkeleton: undefined,
    scale: { x: s, y: s, z: s },
  }
}

function point(c: Composition, id: string): Vec3 | undefined {
  const ch = c.characters.find((e) => e.id === id)
  if (ch) return { x: ch.position.x, y: ch.position.y + 1.2, z: ch.position.z }
  const empty = c.emptyObjects.find((e) => e.id === id)
  if (empty) return { ...empty.position }
  const prop = c.props.find((e) => e.id === id)
  if (prop) return { x: prop.position.x, y: prop.position.y + 0.5, z: prop.position.z }
  const group = c.characterGroups.find((g) => g.id === id)
  if (!group) return undefined
  const pts = group.members.map((m) => point(c, m.id)).filter((p): p is Vec3 => !!p)
  if (!pts.length) return undefined
  return rv({ x: pts.reduce((s, p) => s + p.x, 0) / pts.length, y: pts.reduce((s, p) => s + p.y, 0) / pts.length, z: pts.reduce((s, p) => s + p.z, 0) / pts.length })
}

const SIDE_AZIMUTH: Record<string, number> = { front: 0, right: 90, back: 180, left: -90 }

function groupFit(c: Composition, id: string, shot: string, az: number): number | undefined {
  const group = c.characterGroups.find((g) => g.id === id)
  if (!group) return undefined
  const pts = group.members.map((m) => point(c, m.id)).filter((p): p is Vec3 => !!p)
  if (pts.length < 2) return undefined
  const span = (v: number[]) => Math.max(...v) - Math.min(...v)
  const width = span(pts.map((p) => p.x * Math.cos(az) - p.z * Math.sin(az)))
  const height = span(pts.map((p) => p.y)) + 2.8
  const v = (SHOT_FOV[shot] * Math.PI) / 180
  const h = 2 * Math.atan(ASPECT_16_9 * Math.tan(v / 2))
  return 1.15 * Math.max(width / 2 / Math.tan(h / 2), height / 2 / Math.tan(v / 2)) + 1
}

export function placeCamera(scope: Scope, cmd: Pick<Command, 'shot_size' | 'angle' | 'side' | 'azimuth_deg' | 'look_at' | 'fov'>, i: number, current?: Camera): Camera {
  const c = scope.c
  let targetId = current?.lookAtTarget ?? ''
  let fixed: Vec3 | undefined
  if (cmd.look_at) {
    const hit = scope.resolve(cmd.look_at, i, LOOK_KINDS)
    if (hit.kind === 'prop') {
      targetId = ''
      fixed = point(c, hit.id)
    } else targetId = hit.id
  } else if (!current && c.characters[0]) targetId = c.characters[0].id
  const target = fixed ?? (targetId && targetId !== '__none__' ? point(c, targetId) : undefined) ?? current?.lookAt ?? { ...DEFAULT_CAMERA_LOOK_AT }
  const base = current ?? newCamera('', { lookAtTarget: targetId, lookAt: target })
  const [dx, dy, dz] = [base.position.x - target.x, base.position.y - target.y, base.position.z - target.z]
  const d0 = Math.hypot(dx, dy, dz)
  const shot = cmd.shot_size ?? (d0 < 2 ? 'closeup' : d0 < 3.2 ? 'close' : d0 < 5 ? 'medium' : d0 < 7.5 ? 'full' : 'long')
  const wasShoulder = !!current && Math.abs(dy - 0.55) < 0.01
  const angle = cmd.angle ?? (wasShoulder ? 'over_shoulder' : dy > 3 ? 'bird_eye' : dy < -0.5 ? 'worm_eye' : 'level')
  const r = Math.hypot(dx, dz)
  const along = r <= Math.sqrt(26) ? r / Math.sqrt(1.04) : Math.sqrt(r * r - 1)
  const shoulder = wasShoulder ? Math.atan2(Math.min(1, 0.2 * along), along) : 0
  const deg = cmd.azimuth_deg ?? (cmd.side ? SIDE_AZIMUTH[cmd.side] : current ? ((Math.atan2(dx, dz) - shoulder) * 180) / Math.PI : 0)
  const az = (deg * Math.PI) / 180
  const move = !current || !!(cmd.shot_size || cmd.angle || cmd.side || cmd.azimuth_deg !== undefined || cmd.look_at)
  let position = base.position
  if (move) {
    const fit = targetId ? groupFit(c, targetId, shot, az) : undefined
    const d = fit === undefined ? DISTANCE[shot] : Math.max(DISTANCE[shot], fit)
    const y = angle === 'bird_eye' ? target.y + Math.max(5, 0.8 * d) : angle === 'worm_eye' ? Math.max(0.25, target.y - 1) : angle === 'over_shoulder' ? target.y + 0.55 : target.y + 0.25
    const lateral = angle === 'over_shoulder' ? Math.min(1, 0.2 * d) : 0
    position = rv({ x: target.x + Math.sin(az) * d + Math.cos(az) * lateral, y, z: target.z + Math.cos(az) * d - Math.sin(az) * lateral })
  }
  return {
    ...base,
    position,
    cameraQuaternion: undefined,
    lookAtTarget: targetId,
    lookAt: rv(target),
    cameraRotation: lookAtRotation(position, target),
    fov: cmd.fov ?? (cmd.shot_size ? SHOT_FOV[shot] : base.fov),
  }
}
