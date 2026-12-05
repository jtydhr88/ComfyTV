import { trailKeys } from '@/director3d/keyTrail'
import type { BezierPoint, CharacterTrack, Composition, MotionPath, PropTrack, CameraTrack, Vec3 } from '@/director3d/model'
import { drawStart } from '@/director3d/pathDraft'
import { pathKeys, placeAt, positionTimes, retime } from '@/director3d/pathKeys'
import { bezierPointsOf, makePath, shapePoints, type PathShape } from '@/director3d/paths'
import { ensureTrack, groupCenter, replaceTrack, trackFor, tracksOf, withTimeline, type TrackRef } from '@/director3d/trackEdit'

const atHeight = (p: BezierPoint, y: number): BezierPoint => ({ ...p, anchor: { ...p.anchor, y }, in: p.in && { ...p.in, y }, out: p.out && { ...p.out, y } })

const keysOf = (ref: TrackRef) => (ref.kind === 'character' ? (ref.track as CharacterTrack).transformKeyframes : (ref.track as PropTrack | CameraTrack).keyframes)

function baseY(c: Composition, ref: TrackRef): number {
  if (ref.kind === 'camera') return 0
  const id = ref.track.targetId
  return (c.characters.find((e) => e.id === id) ?? c.props.find((e) => e.id === id))?.position.y ?? groupCenter(c, id)?.y ?? 0
}

function bindKeys(c: Composition, ref: TrackRef, path: MotionPath): Composition {
  const keys = pathKeys(keysOf(ref) as { time: number; position?: Vec3 }[], path, baseY(c, ref))
  const segments = ref.track.speedCurveSegments?.filter((s) => s.propertyKey !== 'position')
  const track = { ...ref.track, speedCurveSegments: segments?.length ? segments : undefined, [ref.kind === 'character' ? 'transformKeyframes' : 'keyframes']: keys }
  return replaceTrack(c, ref.kind, track)
}

export function attachPath(c: Composition, targetId: string, shape: PathShape | null, points: MotionPath['bezierPoints'], cameraName: string, name: string, time = 0): Composition {
  const made = ensureTrack(c, targetId, cameraName)
  if (!made) return c
  const [base, ref] = made
  const cam = c.cameras.find((e) => e.id === targetId)
  const start = shape && drawStart(c, targetId, time)
  const origin = start ? { ...start.position, y: cam?.position.y ?? 0 } : { x: 0, y: 0, z: 0 }
  const pts = shape ? shapePoints(shape, origin, origin, start?.forward) : cam ? points!.map((p) => atHeight(p, cam.position.y)) : points!
  const path = { ...makePath(pts, 0, c.animation.duration, name), orientToPath: !cam }
  const tl = base.animation
  const next = withTimeline(base, { motionPaths: [...tl.motionPaths.filter((p) => p.id !== ref.track.motionPathId), path] })
  const track = { ...ref.track, motionPathId: path.id, motionPathStart: undefined, motionPathEnd: undefined, motionPathOffset: undefined, motionPath: undefined }
  return bindKeys(pts[0] ? toStart(next, targetId, pts[0].anchor) : next, { kind: ref.kind, track }, path)
}

function toStart(c: Composition, id: string, at: Vec3): Composition {
  const move = <T extends { id: string; position: Vec3 }>(list: T[]) => list.map((e) => (e.id === id ? { ...e, position: { ...e.position, x: at.x, z: at.z } } : e))
  return { ...c, characters: move(c.characters), props: move(c.props), cameras: move(c.cameras) }
}

export function patchPath(c: Composition, path: MotionPath): Composition {
  const next = { ...path, points: bezierPointsOf(path).map((b) => b.anchor) }
  const out = withTimeline(c, { motionPaths: c.animation.motionPaths.map((p) => (p.id === path.id ? next : p)) })
  return tracksOf(out.animation).filter((r) => r.track.motionPathId === path.id).reduce((acc, ref) => bindKeys(acc, ref, next), out)
}

export function detachPath(c: Composition, ref: TrackRef): Composition {
  const id = ref.track.motionPathId
  const strip = (keys: { time: number; position?: Vec3 }[]) => keys.map((k) => ({ ...k, position: undefined })).filter((k) => Object.entries(k).some(([f, v]) => f !== 'time' && v !== undefined))
  const segments = ref.track.speedCurveSegments?.filter((s) => s.propertyKey !== 'position')
  const track = {
    ...ref.track,
    motionPathId: undefined,
    motionPath: undefined,
    speedCurveSegments: segments?.length ? segments : undefined,
    [ref.kind === 'character' ? 'transformKeyframes' : 'keyframes']: strip(keysOf(ref)),
  }
  return replaceTrack(withTimeline(c, { motionPaths: c.animation.motionPaths.filter((p) => p.id !== id) }), ref.kind, track)
}

export function pathFromKeys(c: Composition, targetId: string, name: string): Composition {
  const ref = trackFor(c.animation, targetId)
  const keys = ref ? trailKeys(ref) : []
  if (!ref || keys.length < 2) return c
  const y = baseY(c, ref)
  const points: BezierPoint[] = keys.map((k) => ({ anchor: { ...k.position, y: Math.round((k.position.y - y) * 1000) / 1000 }, handleMode: 'vertex' }))
  const path = retime({ ...makePath(points, keys[0].time, keys[keys.length - 1].time, name), orientToPath: false }, keys.map((k) => k.time))
  return bindKeys(withTimeline(c, { motionPaths: [...c.animation.motionPaths, path] }), { kind: ref.kind, track: { ...ref.track, motionPathId: path.id } }, path)
}

export function movePathAt(c: Composition, targetId: string, time: number, position: Vec3): Composition | null {
  const ref = trackFor(c.animation, targetId)
  const path = ref?.track.motionPathId && c.animation.motionPaths.find((p) => p.id === ref.track.motionPathId)
  if (!ref || !path) return null
  return patchPath(c, placeAt(retime(path, positionTimes(keysOf(ref))), time, position, baseY(c, ref)))
}
