import * as THREE from 'three'

import {
  type Camera, type CameraKey, type CameraTrack, type CharacterTrack, type Composition, type JointAngles, type MotionPath,
  type PropTrack, type SpeedCurve, type SceneTimeline, type TrackBase, type TrackProperty, type TransformKey, type Vec3,
} from '@/director3d/model'
import { followPlace } from '@/director3d/cameraPose'
import { blendAngles, gaitAngles, motionAngles } from '@/director3d/gait'
import { samplePath } from '@/director3d/paths'

export const SPEED_PRESETS: Record<Exclude<SpeedCurve['preset'], 'custom'>, [number, number, number, number]> = {
  linear: [0, 0, 1, 1],
  easeIn: [0.42, 0, 1, 1],
  easeOut: [0, 0, 0.58, 1],
  easeInOut: [0.42, 0, 0.58, 1],
  smooth: [0.25, 0.1, 0.25, 1],
}

const KEY_EPSILON = 0.05
const WALK_SPEED = 0.05

const clamp01 = (v: number) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0)
const lerp = (a: number, b: number, k: number) => a + (b - a) * k
const lerpVec = (a: Vec3, b: Vec3, k: number): Vec3 => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), z: lerp(a.z, b.z, k) })
const add = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z })

const bez = (t: number, p1: number, p2: number) => {
  const u = 1 - t
  return 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t
}

export function ease(curve: SpeedCurve | undefined, x: number): number {
  const p = clamp01(x)
  if (!curve) return p
  const [x1, x2] = [clamp01(curve.x1), clamp01(curve.x2)]
  if (Math.abs(x1 - curve.y1) < 1e-6 && Math.abs(x2 - curve.y2) < 1e-6) return p
  let lo = 0
  let hi = 1
  let s = p
  for (let i = 0; i < 24; i++) {
    const v = bez(s, x1, x2)
    if (Math.abs(v - p) < 1e-6) break
    if (v < p) lo = s
    else hi = s
    s = (lo + hi) / 2
  }
  return bez(s, curve.y1, curve.y2)
}

export function curveOf(preset: SpeedCurve['preset'], custom?: [number, number, number, number]): SpeedCurve {
  const [x1, y1, x2, y2] = preset === 'custom' ? custom ?? SPEED_PRESETS.linear : SPEED_PRESETS[preset]
  return { preset, x1, y1, x2, y2 }
}

function remap(t: number, start: number, end: number, curve?: SpeedCurve) {
  if (!curve || end <= start || t <= start || t >= end) return Math.min(Math.max(t, start), end)
  return start + ease(curve, (t - start) / (end - start)) * (end - start)
}

interface Keyed { time: number }

function spanOf<K extends Keyed>(keys: K[], t: number, prop: TrackProperty, track: TrackBase) {
  const first = keys[0]
  const last = keys[keys.length - 1]
  const segmented = !!track.speedCurveSegments?.length
  const segments = track.speedCurveSegments?.filter((s) => s.propertyKey === prop)
  const time = segmented ? t : remap(t, first.time, last.time, track.speedCurve)
  let i = keys.findIndex((k, j) => j < keys.length - 1 && time >= k.time && time <= keys[j + 1].time)
  if (i < 0) i = keys.length - 2
  const [a, b] = [keys[i], keys[i + 1]]
  const local = (time - a.time) / Math.max(b.time - a.time, 1e-6)
  const curve = segments?.find((s) => Math.abs(s.start - a.time) <= 1e-3 && Math.abs(s.end - b.time) <= 1e-3)?.curve
  return { i, a, b, alpha: segmented ? ease(curve, local) : clamp01(local) }
}

const curves = new WeakMap<object, THREE.CatmullRomCurve3>()

function catmull(keys: object[], points: () => Vec3[]) {
  let curve = curves.get(keys)
  if (!curve) {
    curve = new THREE.CatmullRomCurve3(points().map((p) => new THREE.Vector3(p.x, p.y, p.z)))
    curves.set(keys, curve)
  }
  return curve
}

const sorted = new WeakMap<object, Map<string, Keyed[]>>()

function keysWith<K extends Keyed>(keys: K[], prop: string): K[] {
  let byProp = sorted.get(keys)
  if (!byProp) sorted.set(keys, (byProp = new Map()))
  let list = byProp.get(prop) as K[] | undefined
  if (!list) {
    list = keys.filter((k) => (k as Record<string, unknown>)[prop] !== undefined).sort((a, b) => a.time - b.time)
    byProp.set(prop, list)
  }
  return list
}

function orbitArc(keys: CameraKey[], i: number, alpha: number): Vec3 | null {
  if (keys.length < 4 || !keys.every((k) => k.lookAt && k.position)) return null
  const center = keys[0].lookAt!
  const angles: number[] = []
  const radii: number[] = []
  for (const k of keys) {
    const l = k.lookAt!
    if (Math.abs(l.x - center.x) > 1e-3 || Math.abs(l.y - center.y) > 1e-3 || Math.abs(l.z - center.z) > 1e-3) return null
    const r = Math.hypot(k.position!.x - center.x, k.position!.z - center.z)
    if (r <= 0.03) return null
    let a = Math.atan2(k.position!.z - center.z, k.position!.x - center.x)
    const prev = angles.at(-1)
    if (prev !== undefined) {
      while (a - prev > Math.PI) a -= 2 * Math.PI
      while (a - prev <= -Math.PI) a += 2 * Math.PI
    }
    angles.push(a)
    radii.push(r)
  }
  const sweep = Math.abs(angles.at(-1)! - angles[0])
  if (sweep < 0.45 * Math.PI || sweep > 2.1 * Math.PI) return null
  const angle = lerp(angles[i], angles[i + 1], alpha)
  const radius = lerp(radii[i], radii[i + 1], alpha)
  return { x: center.x + Math.cos(angle) * radius, y: lerp(keys[i].position!.y, keys[i + 1].position!.y, alpha), z: center.z + Math.sin(angle) * radius }
}

function sampleVec<K extends Keyed>(all: K[], t: number, prop: 'position' | 'rotation' | 'scale' | 'lookAt', fallback: Vec3, track: TrackBase, smooth: boolean): Vec3 {
  const keys = keysWith(all, prop) as (K & Record<string, Vec3>)[]
  if (!keys.length) return fallback
  if (keys.length === 1 || t <= keys[0].time) return keys[0][prop]
  if (t >= keys[keys.length - 1].time) return keys[keys.length - 1][prop]
  const { i, a, b, alpha } = spanOf(keys, t, prop, track)
  if (smooth && track.interpolation === 'catmullRom' && keys.length >= 3) {
    const arc = prop === 'position' ? orbitArc(keys as unknown as CameraKey[], i, alpha) : null
    if (arc) return arc
    const p = catmull(keys, () => keys.map((k) => k[prop])).getPoint(clamp01((i + alpha) / (keys.length - 1)))
    return { x: p.x, y: p.y, z: p.z }
  }
  return lerpVec(a[prop], b[prop], alpha)
}

function sampleNumber(all: CameraKey[], t: number, fallback: number, track: TrackBase): number {
  const keys = keysWith(all, 'fov')
  if (!keys.length) return fallback
  if (keys.length === 1 || t <= keys[0].time) return keys[0].fov!
  if (t >= keys[keys.length - 1].time) return keys[keys.length - 1].fov!
  const { a, b, alpha } = spanOf(keys, t, 'fov', track)
  return lerp(a.fov!, b.fov!, alpha)
}

const qa = new THREE.Quaternion()
const qb = new THREE.Quaternion()

function sampleQuat(all: CameraKey[], t: number, fallback: Camera['cameraQuaternion'], track: TrackBase): Camera['cameraQuaternion'] {
  const keys = keysWith(all, 'quaternion')
  if (!keys.length) return fallback
  if (keys.length === 1 || t <= keys[0].time) return keys[0].quaternion
  if (t >= keys[keys.length - 1].time) return keys[keys.length - 1].quaternion
  const { a, b, alpha } = spanOf(keys, t, 'quaternion', track)
  qa.fromArray(a.quaternion!).normalize()
  qb.fromArray(b.quaternion!).normalize()
  qa.slerp(qb, alpha)
  if (qa.w < 0) qa.set(-qa.x, -qa.y, -qa.z, -qa.w)
  return qa.toArray() as [number, number, number, number]
}

function samplePose(track: CharacterTrack, t: number, fallback: JointAngles): JointAngles {
  const keys = keysWith(track.poseKeyframes, 'jointAngles')
  if (!keys.length) return fallback
  if (keys.length === 1 || t <= keys[0].time) return keys[0].jointAngles
  if (t >= keys[keys.length - 1].time) return keys[keys.length - 1].jointAngles
  const { a, b, alpha } = spanOf(keys, t, 'pose', track)
  return blendAngles(a.jointAngles, b.jointAngles, alpha)
}

export function trackPath(track: TrackBase, paths: MotionPath[]): MotionPath | undefined {
  const path = (track.motionPathId ? paths.find((p) => p.id === track.motionPathId) : undefined) ?? track.motionPath
  if (!path) return undefined
  return { ...path, start: track.motionPathStart ?? path.start, end: track.motionPathEnd ?? path.end, offset: track.motionPathOffset ?? path.offset }
}

function onPath(path: MotionPath | undefined, keys: Keyed[], t: number, track: TrackBase) {
  if (!path?.enabled || path.end <= path.start || t < path.start) return null
  const segments = track.speedCurveSegments?.filter((s) => s.propertyKey === 'position')
  const positions = keysWith(keys, 'position')
  let time = remap(t, path.start, path.end, track.speedCurveSegments?.length ? undefined : track.speedCurve)
  if (segments?.length && positions.length >= 2 && t > positions[0].time && t < positions[positions.length - 1].time) {
    const { a, b, alpha } = spanOf(positions, t, 'position', track)
    time = a.time + alpha * (b.time - a.time)
  }
  return samplePath(path, (Math.min(time, path.end) - path.start) / Math.max(path.end - path.start, 1e-6))
}

interface Transform { position: Vec3; rotation: Vec3; scale: Vec3 }

function sampleTransform(track: CharacterTrack | PropTrack, t: number, base: Transform, path: MotionPath | undefined): Transform {
  const keys: TransformKey[] = 'transformKeyframes' in track ? track.transformKeyframes : track.keyframes
  const rotation = sampleVec(keys, t, 'rotation', base.rotation, track, false)
  const hit = onPath(path, keys, t, track)
  const offset = path?.offset ?? { x: 0, y: 0, z: 0 }
  return {
    position: hit ? { x: hit.position.x + offset.x, y: base.position.y + hit.position.y + offset.y, z: hit.position.z + offset.z } : sampleVec(keys, t, 'position', base.position, track, true),
    rotation: hit && path?.orientToPath ? { ...rotation, y: hit.yaw } : rotation,
    scale: sampleVec(keys, t, 'scale', base.scale, track, false),
  }
}

function speedAt(track: CharacterTrack | PropTrack, t: number, base: Transform, path: MotionPath | undefined, duration: number) {
  const [a, b] = [Math.max(0, t - 0.05), Math.min(duration, t + 0.05)]
  if (b <= a) return 0
  const p = sampleTransform(track, a, base, path).position
  const q = sampleTransform(track, b, base, path).position
  return Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) / (b - a)
}

const memberKey = (kind: string, id: string) => `${kind}:${id}`

function cameraPose(c: Composition, cam: Camera, track: CameraTrack | undefined, t: number, positions: Map<string, Vec3>, rotations: Map<string, Vec3>, path: MotionPath | undefined): Camera {
  const target = cam.lookAtTarget && cam.lookAtTarget !== '__none__' ? targetAt(c, cam.lookAtTarget, positions) : null
  let next: Camera = cam
  if (track && (track.keyframes.length || path)) {
    const keys = track.keyframes
    const hit = onPath(path, keys, t, track)
    const offset = path?.offset ?? { x: 0, y: 0, z: 0 }
    next = {
      ...cam,
      position: hit ? { x: hit.position.x + offset.x, y: hit.position.y + offset.y, z: hit.position.z + offset.z } : sampleVec(keys, t, 'position', cam.position, track, true),
      cameraQuaternion: sampleQuat(keys, t, cam.cameraQuaternion, track),
      lookAt: target ?? sampleVec(keys, t, 'lookAt', cam.lookAt, track, true),
      fov: sampleNumber(keys, t, cam.fov, track),
    }
  } else if (target) next = { ...cam, lookAt: target }
  const followed = cam.followTargetId ? positions.get(cam.followTargetId) ?? targetAt(c, cam.followTargetId, positions, 0) : null
  if (!followed) return next
  if (track?.keyframes.some((k) => k.position)) next = { ...next, followOffset: next.position }
  const { position, lookAt } = followPlace(next, followed, rotations.get(cam.followTargetId!)?.y)
  return lookAt ? { ...next, position, lookAtTarget: '', cameraQuaternion: undefined, lookAt } : { ...next, position }
}

function targetAt(c: Composition, id: string, positions: Map<string, Vec3>, lift = 1.2): Vec3 | null {
  const p = positions.get(id)
  const ch = c.characters.find((e) => e.id === id)
  if (ch) return add(p ?? ch.position, { x: 0, y: lift, z: 0 })
  const prop = c.props.find((e) => e.id === id)
  if (prop) return add(p ?? prop.position, { x: 0, y: lift ? 0.5 : 0, z: 0 })
  const empty = c.emptyObjects.find((e) => e.id === id)
  if (empty) return p ?? empty.position
  const group = c.characterGroups.find((g) => g.id === id)
  if (!group) return null
  const points = group.members.map((m) => targetAt(c, m.id, positions, lift)).filter((v): v is Vec3 => !!v)
  if (!points.length) return null
  const sum = points.reduce(add)
  return { x: sum.x / points.length, y: sum.y / points.length, z: sum.z / points.length }
}

export function sampleComposition(c: Composition, time: number): Composition {
  const tl = c.animation
  const t = Math.min(tl.duration, Math.max(0, time))
  const grouped = new Set<string>()
  for (const gt of tl.groupTracks) for (const m of c.characterGroups.find((g) => g.id === gt.targetId)?.members ?? []) grouped.add(memberKey(m.kind, m.id))
  const positions = new Map<string, Vec3>()
  const rotations = new Map<string, Vec3>()
  const characters = c.characters.map((ch) => {
    const track = tl.characterTracks.find((tr) => tr.targetId === ch.id)
    if (!track) return ch
    const path = grouped.has(memberKey('character', ch.id)) ? undefined : trackPath(track, tl.motionPaths)
    const pose = sampleTransform(track, t, ch, path)
    const clip = track.motionClips.find((m) => t >= m.start && t <= m.end)
    if (!clip) return { ...ch, ...pose, jointAngles: track.autoWalk && speedAt(track, t, ch, path, tl.duration) > WALK_SPEED ? gaitAngles(t) : samplePose(track, t, ch.jointAngles) }
    return { ...ch, ...pose, jointAngles: motionAngles(clip.motion, (remap(t, clip.start, clip.end, track.speedCurve) - clip.start) * (clip.speed ?? 1)) }
  })
  const props = c.props.map((p) => {
    const track = tl.propTracks.find((tr) => tr.targetId === p.id)
    if (!track) return p
    return { ...p, ...sampleTransform(track, t, p, grouped.has(memberKey('prop', p.id)) ? undefined : trackPath(track, tl.motionPaths)) }
  })
  for (const e of [...characters, ...props]) positions.set(e.id, e.position)
  const emptyObjects = [...c.emptyObjects]
  for (const gt of tl.groupTracks) {
    const group = c.characterGroups.find((g) => g.id === gt.targetId)
    if (!group) continue
    const center = targetAt(c, group.id, positions, 0)
    if (!center) continue
    const path = trackPath(gt, tl.motionPaths)
    const base = { position: center, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }
    const moved = sampleTransform(gt, t, base, path)
    const moving = speedAt(gt, t, base, path, tl.duration) > WALK_SPEED
    for (const m of group.members) {
      const at = positions.get(m.id) ?? targetAt(c, m.id, positions, 0)
      if (!at) continue
      const offset = gt.memberOffsets?.[memberKey(m.kind, m.id)] ?? { x: at.x - center.x, y: at.y - center.y, z: at.z - center.z }
      const position = add(moved.position, offset)
      const yaw = path?.orientToPath ? moved.rotation.y : undefined
      const turn = <T extends { rotation: Vec3 }>(e: T) => (yaw === undefined ? e.rotation : { ...e.rotation, y: yaw })
      const ci = characters.findIndex((e) => e.id === m.id)
      const own = tl.characterTracks.some((tr) => tr.targetId === m.id)
      if (ci >= 0) characters[ci] = { ...characters[ci], position, rotation: turn(characters[ci]), ...(moving && !own ? { jointAngles: gaitAngles(t) } : {}) }
      const pi = props.findIndex((e) => e.id === m.id)
      if (pi >= 0) props[pi] = { ...props[pi], position, rotation: turn(props[pi]) }
      const ei = emptyObjects.findIndex((e) => e.id === m.id)
      if (ei >= 0) emptyObjects[ei] = { ...emptyObjects[ei], position }
      positions.set(m.id, position)
    }
  }
  for (const ch of characters) rotations.set(ch.id, ch.rotation)
  for (const e of emptyObjects) positions.set(e.id, e.position)
  const cameras = c.cameras.map((cam) => {
    const track = tl.cameraTracks.find((tr) => tr.targetId === cam.id)
    return cameraPose(c, cam, track, t, positions, rotations, track ? trackPath(track, tl.motionPaths) : undefined)
  })
  return { ...c, characters, props, emptyObjects, cameras }
}

export const sameTime = (a: number, b: number) => Math.abs(a - b) <= KEY_EPSILON

export function upsertKey<K extends Keyed>(keys: K[], key: K): K[] {
  const i = keys.findIndex((k) => sameTime(k.time, key.time))
  const next = i < 0 ? [...keys, key] : keys.map((k, j) => (j === i ? { ...k, ...key, time: key.time } : k))
  return next.sort((a, b) => a.time - b.time)
}

export function newCameraTrack(targetId: string, name: string, id: string): CameraTrack {
  return { id, name, targetId, keyframes: [], interpolation: 'linear' }
}

export function newCharacterTrack(targetId: string, id: string): CharacterTrack {
  return { id, targetId, transformKeyframes: [], poseKeyframes: [], motionClips: [], autoWalk: true, interpolation: 'linear' }
}

export function newPropTrack(targetId: string, id: string): PropTrack {
  return { id, targetId, keyframes: [], interpolation: 'linear' }
}

export function timelineTimes(tl: SceneTimeline): number[] {
  return [
    ...tl.characterTracks.flatMap((tr) => [...tr.transformKeyframes.map((k) => k.time), ...tr.poseKeyframes.map((k) => k.time), ...tr.motionClips.flatMap((m) => [m.start, m.end])]),
    ...tl.propTracks.flatMap((tr) => tr.keyframes.map((k) => k.time)),
    ...tl.groupTracks.flatMap((tr) => tr.keyframes.map((k) => k.time)),
    ...tl.cameraTracks.flatMap((tr) => tr.keyframes.map((k) => k.time)),
  ]
}
