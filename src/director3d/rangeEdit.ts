import type { CharacterTrack, Composition, PropTrack } from '@/director3d/model'
import { replaceTrack, withTimeline, type TrackRef } from '@/director3d/trackEdit'

export type Span = [number, number]

export function keySpan(ref: TrackRef): Span | null {
  const tr = ref.track as CharacterTrack & PropTrack
  const times = (ref.kind === 'character' ? [...tr.transformKeyframes, ...tr.poseKeyframes] : tr.keyframes).map((k) => k.time)
  return times.length ? [Math.min(...times), Math.max(...times)] : null
}

export const remap = (from: Span, to: Span, duration: number) => (time: number) => {
  const k = from[1] - from[0] > 0.001 ? (time - from[0]) / (from[1] - from[0]) : 0
  return Math.min(duration, Math.max(0, Math.round((to[0] + k * (to[1] - to[0])) * 1000) / 1000))
}

export function rescaleTrack(c: Composition, ref: TrackRef, from: Span, to: Span): Composition {
  const map = remap(from, to, c.animation.duration)
  const tr = ref.track as CharacterTrack & PropTrack
  const keys = <K extends { time: number }>(list: K[]) => list.map((k) => ({ ...k, time: map(k.time) })).sort((a, b) => a.time - b.time)
  const segments = tr.speedCurveSegments?.flatMap((s) => (map(s.end) > map(s.start) + 0.001 ? [{ ...s, start: map(s.start), end: map(s.end) }] : []))
  const own = tr.motionPathStart !== undefined && tr.motionPathEnd !== undefined && map(tr.motionPathEnd) > map(tr.motionPathStart) + 0.001
  const paths = c.animation.motionPaths.map((p) => (p.id === tr.motionPathId && map(p.end) > map(p.start) + 0.001 ? { ...p, start: map(p.start), end: map(p.end) } : p))
  return replaceTrack(withTimeline(c, { motionPaths: paths }), ref.kind, {
    ...tr,
    ...(ref.kind === 'character' ? { transformKeyframes: keys(tr.transformKeyframes), poseKeyframes: keys(tr.poseKeyframes) } : { keyframes: keys(tr.keyframes) }),
    speedCurveSegments: segments?.length ? segments : undefined,
    ...(own ? { motionPathStart: map(tr.motionPathStart!), motionPathEnd: map(tr.motionPathEnd!) } : null),
  })
}
