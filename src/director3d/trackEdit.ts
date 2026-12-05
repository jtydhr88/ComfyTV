import {
  MAIN_CAMERA_TRACK_ID, mainCamera, newId,
  type CameraTrack, type CharacterTrack, type Composition, type EntityKind, type PropTrack,
  type SpeedCurve, type SceneTimeline, type TrackBase, type TrackProperty, type Vec3,
} from '@/director3d/model'
import { positionTimes, retime } from '@/director3d/pathKeys'
import { newCameraTrack, newCharacterTrack, newPropTrack, sameTime, sampleComposition, upsertKey } from '@/director3d/timeline'

type TrackKind = 'character' | 'prop' | 'group' | 'camera'
export interface TrackRef { kind: TrackKind; track: TrackBase }

const LISTS = { character: 'characterTracks', prop: 'propTracks', group: 'groupTracks', camera: 'cameraTracks' } as const

export function tracksOf(tl: SceneTimeline): TrackRef[] {
  return [
    ...tl.groupTracks.map((track) => ({ kind: 'group' as const, track })),
    ...tl.characterTracks.map((track) => ({ kind: 'character' as const, track })),
    ...tl.propTracks.map((track) => ({ kind: 'prop' as const, track })),
    ...tl.cameraTracks.map((track) => ({ kind: 'camera' as const, track })),
  ]
}

export const trackFor = (tl: SceneTimeline, targetId: string) => tracksOf(tl).find((r) => r.track.targetId === targetId)

export function withTimeline(c: Composition, patch: Partial<SceneTimeline>): Composition {
  return { ...c, animation: { ...c.animation, ...patch } }
}

export function replaceTrack<T extends { id: string }>(c: Composition, kind: TrackKind, track: T): Composition {
  const key = LISTS[kind]
  const list = c.animation[key] as { id: string }[]
  const next = list.some((tr) => tr.id === track.id) ? list.map((tr) => (tr.id === track.id ? track : tr)) : [...list, track]
  return withTimeline(c, { [key]: next })
}

export function trackKind(c: Composition, targetId: string): TrackKind | null {
  const kind: EntityKind | undefined = c.characters.some((e) => e.id === targetId) ? 'character' : c.props.some((e) => e.id === targetId) ? 'prop'
    : c.cameras.some((e) => e.id === targetId) ? 'camera' : c.characterGroups.some((e) => e.id === targetId) ? 'group' : undefined
  return kind ?? null
}

export const keyable = (c: Composition, id: string) => !c.cameras.some((e) => e.id === id) || mainCamera(c)?.id === id

export function ensureTrack(c: Composition, targetId: string, cameraName: string): [Composition, TrackRef] | null {
  const found = trackFor(c.animation, targetId)
  if (found) return [c, found]
  const kind = trackKind(c, targetId)
  if (!kind) return null
  if (kind === 'camera') {
    if (!keyable(c, targetId)) return null
    const track = newCameraTrack(targetId, cameraName, MAIN_CAMERA_TRACK_ID)
    return [withTimeline(c, { cameraTracks: [track], activeCameraTrackId: track.id }), { kind, track }]
  }
  const track = kind === 'character' ? newCharacterTrack(targetId, newId()) : newPropTrack(targetId, newId())
  return [replaceTrack(c, kind, track), { kind, track }]
}

export function newTrack(c: Composition, targetId: string, cameraName: string): [Composition, TrackRef] | null {
  const made = ensureTrack(c, targetId, cameraName)
  if (made?.[1].kind !== 'group') return made
  const next = setKey(made[0], targetId, ['position'], 0, cameraName)
  return [next, trackFor(next.animation, targetId)!]
}

export function groupCenter(c: Composition, id: string): Vec3 | null {
  const members = c.characterGroups.find((g) => g.id === id)?.members ?? []
  const points = members.map((m) => [...c.characters, ...c.props, ...c.emptyObjects].find((e) => e.id === m.id)?.position).filter((p): p is Vec3 => !!p)
  if (!points.length) return null
  return { x: points.reduce((s, p) => s + p.x, 0) / points.length, y: points.reduce((s, p) => s + p.y, 0) / points.length, z: points.reduce((s, p) => s + p.z, 0) / points.length }
}

function keyValues(c: Composition, targetId: string, props: TrackProperty[]): Record<string, unknown> {
  const ch = c.characters.find((e) => e.id === targetId)
  const prop = c.props.find((e) => e.id === targetId)
  const cam = c.cameras.find((e) => e.id === targetId)
  const out: Record<string, unknown> = {}
  for (const p of props) {
    if (p === 'pose' && ch) out.jointAngles = ch.jointAngles
    else if (cam && p === 'position' && cam.followTargetId) out.position = cam.followOffset
    else if (cam && (p === 'position' || p === 'lookAt' || p === 'fov')) out[p] = cam[p]
    else if (cam && p === 'quaternion' && cam.cameraQuaternion) out.quaternion = cam.cameraQuaternion
    else if ((ch ?? prop) && (p === 'position' || p === 'rotation' || p === 'scale')) out[p] = (ch ?? prop)![p]
    else if (p === 'position' && c.characterGroups.some((g) => g.id === targetId)) out.position = groupCenter(c, targetId)
  }
  return out
}

export function setKey(c: Composition, targetId: string, props: TrackProperty[], time: number, cameraName: string, values?: Record<string, unknown>): Composition {
  const made = ensureTrack(c, targetId, cameraName)
  if (!made) return c
  const [next, { kind, track }] = made
  const v = values ?? keyValues(sampleComposition(next, time), targetId, props)
  if (kind === 'character') {
    const tr = track as CharacterTrack
    const { jointAngles, ...transform } = v
    let out: CharacterTrack = tr
    if (Object.keys(transform).length) out = { ...out, transformKeyframes: upsertKey(out.transformKeyframes, { time, ...transform }) }
    if (jointAngles) out = { ...out, poseKeyframes: upsertKey(out.poseKeyframes, { time, jointAngles: jointAngles as CharacterTrack['poseKeyframes'][0]['jointAngles'] }) }
    return replaceTrack(next, kind, out)
  }
  const tr = track as PropTrack | CameraTrack
  return replaceTrack(next, kind, { ...tr, keyframes: upsertKey(tr.keyframes as { time: number }[], { time, ...v }) })
}

const strip = <K extends { time: number }>(keys: K[], time: number | null, prop: string) =>
  keys.map((k) => (time === null || sameTime(k.time, time) ? ({ ...k, [prop]: undefined } as K) : k)).filter((k) => Object.entries(k).some(([f, v]) => f !== 'time' && v !== undefined))

export function deleteKey(c: Composition, ref: TrackRef, prop: TrackProperty, time: number): Composition {
  if (ref.kind === 'character') {
    const tr = ref.track as CharacterTrack
    return replaceTrack(c, 'character', prop === 'pose'
      ? { ...tr, poseKeyframes: tr.poseKeyframes.filter((k) => !sameTime(k.time, time)) }
      : { ...tr, transformKeyframes: strip(tr.transformKeyframes, time, prop) })
  }
  const tr = ref.track as PropTrack | CameraTrack
  return replaceTrack(c, ref.kind, { ...tr, keyframes: strip(tr.keyframes as { time: number }[], time, prop) })
}

export function deleteKeysAt(c: Composition, ref: TrackRef, time: number): Composition {
  const keep = <K extends { time: number }>(keys: K[]) => keys.filter((k) => !sameTime(k.time, time))
  if (ref.kind === 'character') {
    const tr = ref.track as CharacterTrack
    return replaceTrack(c, 'character', { ...tr, transformKeyframes: keep(tr.transformKeyframes), poseKeyframes: keep(tr.poseKeyframes) })
  }
  const tr = ref.track as PropTrack | CameraTrack
  return replaceTrack(c, ref.kind, { ...tr, keyframes: keep(tr.keyframes as { time: number }[]) })
}

export function deleteProperty(c: Composition, ref: TrackRef, prop: TrackProperty): Composition {
  const tr = ref.track as CharacterTrack & PropTrack
  const next = replaceTrack(c, ref.kind, ref.kind !== 'character' ? { ...tr, keyframes: strip(tr.keyframes, null, prop) }
    : prop === 'pose' ? { ...tr, poseKeyframes: [] } : { ...tr, transformKeyframes: strip(tr.transformKeyframes, null, prop) })
  if (prop !== 'position' || !(tr.motionPathId || tr.motionPath)) return next
  const left = trackFor(next.animation, tr.targetId)!.track
  const segments = left.speedCurveSegments?.filter((seg) => seg.propertyKey !== 'position')
  return replaceTrack(withTimeline(next, { motionPaths: next.animation.motionPaths.filter((p) => p.id !== tr.motionPathId) }), ref.kind,
    { ...left, motionPathId: undefined, motionPath: undefined, speedCurveSegments: segments })
}

function moveWhole<K extends { time: number }>(keys: K[], from: number, to: number): K[] {
  const key = keys.find((k) => sameTime(k.time, from))
  return key ? upsertKey(keys.filter((k) => k !== key), { ...key, time: to }) : keys
}

function moveField<K extends { time: number }>(keys: K[], from: number, to: number, field: string): K[] {
  const value = (keys.find((k) => sameTime(k.time, from)) as Record<string, unknown> | undefined)?.[field]
  return value === undefined ? keys : upsertKey(strip(keys, from, field), { time: to, [field]: value } as unknown as K)
}

function movedKeys(c: Composition, ref: TrackRef, from: number, to: number, prop?: TrackProperty): [Composition, { time: number }[]] {
  if (ref.kind === 'character') {
    const tr = ref.track as CharacterTrack
    const transform = prop === 'pose' ? tr.transformKeyframes : prop ? moveField(tr.transformKeyframes, from, to, prop) : moveWhole(tr.transformKeyframes, from, to)
    const poses = !prop || prop === 'pose' ? moveWhole(tr.poseKeyframes, from, to) : tr.poseKeyframes
    return [replaceTrack(c, 'character', { ...tr, transformKeyframes: transform, poseKeyframes: poses }), transform]
  }
  const tr = ref.track as PropTrack | CameraTrack
  const keys = tr.keyframes as { time: number }[]
  const moved = prop && ref.kind !== 'camera' ? moveField(keys, from, to, prop) : moveWhole(keys, from, to)
  return [replaceTrack(c, ref.kind, { ...tr, keyframes: moved }), moved]
}

export function moveKey(c: Composition, ref: TrackRef, from: number, to: number, prop?: TrackProperty): Composition {
  const [next, keys] = movedKeys(c, ref, from, to, prop)
  const id = ref.track.motionPathId
  if (!id || (prop && prop !== 'position' && ref.kind !== 'camera')) return next
  return withTimeline(next, { motionPaths: next.animation.motionPaths.map((p) => (p.id === id ? retime(p, positionTimes(keys)) : p)) })
}

export function removeTrack(c: Composition, ref: TrackRef): Composition {
  const key = LISTS[ref.kind]
  const tl = c.animation
  const first = ref.kind === 'character' ? (ref.track as CharacterTrack).transformKeyframes.find((k) => k.position)?.position : undefined
  const base = first ? { ...c, characters: c.characters.map((e) => (e.id === ref.track.targetId ? { ...e, position: { ...first } } : e)) } : c
  return withTimeline(base, {
    [key]: (tl[key] as TrackBase[]).filter((tr) => tr.id !== ref.track.id),
    motionPaths: tl.motionPaths.filter((p) => p.id !== ref.track.motionPathId),
  })
}

export function patchTrack(c: Composition, ref: TrackRef, patch: Partial<TrackBase> & Record<string, unknown>): Composition {
  return replaceTrack(c, ref.kind, { ...ref.track, ...patch })
}

export function setSpeedCurve(c: Composition, ref: TrackRef, prop: TrackProperty, span: [number, number], curve: SpeedCurve): Composition {
  const rest = (ref.track.speedCurveSegments ?? []).filter((s) => !(s.propertyKey === prop && sameTime(s.start, span[0]) && sameTime(s.end, span[1])))
  return patchTrack(c, ref, { speedCurve: undefined, speedCurveSegments: [...rest, { propertyKey: prop, start: span[0], end: span[1], curve }] })
}

export function keyTimes(ref: TrackRef, prop: TrackProperty): number[] {
  if (ref.kind === 'character') {
    const tr = ref.track as CharacterTrack
    return prop === 'pose' ? tr.poseKeyframes.map((k) => k.time) : tr.transformKeyframes.filter((k) => k[prop as 'position'] !== undefined).map((k) => k.time)
  }
  return ((ref.track as PropTrack | CameraTrack).keyframes as { time: number }[]).filter((k) => (k as Record<string, unknown>)[prop] !== undefined).map((k) => k.time)
}
