import type { CameraTrack, CharacterTrack, Composition, PropTrack, Vec3 } from '@/director3d/model'
import { sampleComposition } from '@/director3d/timeline'
import { groupCenter, type TrackRef } from '@/director3d/trackEdit'

export interface Trail { line: Vec3[]; keys: { time: number; position: Vec3 }[]; aims: [Vec3, Vec3][] }

const STEPS = 32

export function trailKeys(ref: TrackRef): { time: number; position: Vec3 }[] {
  const all: { time: number; position?: Vec3 }[] = ref.kind === 'character' ? (ref.track as CharacterTrack).transformKeyframes : (ref.track as PropTrack | CameraTrack).keyframes
  return all.filter((k) => k.position).map((k) => ({ time: k.time, position: k.position! })).sort((a, b) => a.time - b.time)
}

export function shownAt(c: Composition, ref: TrackRef, time: number): Vec3 | null {
  const s = sampleComposition(c, time)
  const id = ref.track.targetId
  return ref.kind === 'group' ? groupCenter(s, id) : ([...s.characters, ...s.props, ...s.cameras].find((e) => e.id === id)?.position ?? null)
}

export function keyTrail(c: Composition, ref: TrackRef): Trail | null {
  if (ref.track.motionPathId || c.cameras.find((e) => e.id === ref.track.targetId)?.followTargetId) return null
  const keys = trailKeys(ref)
  if (keys.length < 2) return null
  const [a, b] = [keys[0].time, keys[keys.length - 1].time]
  const times = [...Array.from({ length: STEPS + 1 }, (_, i) => a + ((b - a) * i) / STEPS), ...keys.map((k) => k.time)].sort((x, y) => x - y)
  const aims = ref.kind === 'camera' ? (ref.track as CameraTrack).keyframes.flatMap((k): [Vec3, Vec3][] => (k.position && k.lookAt ? [[k.position, k.lookAt]] : [])) : []
  return { line: times.map((t) => shownAt(c, ref, t)).filter((p): p is Vec3 => !!p), keys, aims }
}
