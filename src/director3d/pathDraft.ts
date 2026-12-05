import type { BezierPoint, Composition, Vec3 } from '@/director3d/model'
import { isClosed } from '@/director3d/pathKeys'
import { sampleComposition } from '@/director3d/timeline'
import { groupCenter } from '@/director3d/trackEdit'

export interface DraftStart { position: Vec3; forward: Vec3 }

const yawForward = (deg: number): Vec3 => ({ x: Math.sin((deg * Math.PI) / 180), y: 0, z: Math.cos((deg * Math.PI) / 180) })

export function drawStart(c: Composition, targetId: string, time: number): DraftStart | null {
  const s = sampleComposition(c, time)
  const cam = s.cameras.find((e) => e.id === targetId)
  if (cam) return { position: { ...cam.position, y: 0 }, forward: { x: cam.lookAt.x - cam.position.x, y: 0, z: cam.lookAt.z - cam.position.z } }
  const e = s.characters.find((x) => x.id === targetId) ?? s.props.find((x) => x.id === targetId)
  if (e) return { position: { ...e.position, y: 0 }, forward: yawForward(e.rotation.y) }
  const g = groupCenter(s, targetId)
  return g && { position: { ...g, y: 0 }, forward: { x: 0, y: 0, z: 1 } }
}

export function leadOut(points: BezierPoint[], forward: Vec3): BezierPoint[] {
  const [a, b] = points
  const len = Math.hypot(forward.x, forward.z)
  if (!b || len < 1e-4) return points
  const d = Math.hypot(b.anchor.x - a.anchor.x, b.anchor.y - a.anchor.y, b.anchor.z - a.anchor.z)
  if (d < 1e-4) return points
  const k = Math.min(d / 3, 1.5) / len
  const out = { x: a.anchor.x + forward.x * k, y: a.anchor.y, z: a.anchor.z + forward.z * k }
  return [{ ...a, out, handleMode: (a.handleMode ?? 'vertex') === 'vertex' ? 'asymmetric' : a.handleMode }, ...points.slice(1)]
}

const third = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x + (b.x - a.x) / 3, y: a.y + (b.y - a.y) / 3, z: a.z + (b.z - a.z) / 3 })

export function extendAt(points: BezierPoint[], index: number, at: Vec3): { points: BezierPoint[]; index: number } | null {
  if (points.length < 2 || isClosed(points) || (index !== 0 && index !== points.length - 1)) return null
  const end = points[index]
  const curved = (end.handleMode ?? 'vertex') !== 'vertex'
  const added: BezierPoint = { anchor: at, [index === 0 ? 'out' : 'in']: curved ? third(at, end.anchor) : undefined, handleMode: curved ? 'asymmetric' : 'vertex' }
  const rest = points.map((p) => ({ ...p, timeRatio: undefined }))
  return index === 0 ? { points: [added, ...rest], index: 0 } : { points: [...rest, added], index: rest.length }
}

const MAX_STROKE_POINTS = 120
const flat = (a: Vec3, b: Vec3) => Math.hypot(a.x - b.x, a.z - b.z)

function offLine(p: Vec3, a: Vec3, b: Vec3) {
  const [dx, dz] = [b.x - a.x, b.z - a.z]
  const len = dx * dx + dz * dz
  if (len <= 1e-8) return flat(p, a)
  const k = Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.z - a.z) * dz) / len))
  return Math.hypot(p.x - a.x - dx * k, p.z - a.z - dz * k)
}

function simplify(points: Vec3[], epsilon: number): Vec3[] {
  if (points.length <= 2) return points
  let [far, at] = [0, 0]
  for (let i = 1; i < points.length - 1; i++) {
    const d = offLine(points[i], points[0], points[points.length - 1])
    if (d > far) [far, at] = [d, i]
  }
  return far <= epsilon ? [points[0], points[points.length - 1]] : [...simplify(points.slice(0, at + 1), epsilon).slice(0, -1), ...simplify(points.slice(at), epsilon)]
}

export function autoHandles(points: BezierPoint[]): BezierPoint[] {
  return points.map(({ anchor, in: hin, out, handleMode }, i) => {
    const [prev, next] = [points[i - 1]?.anchor ?? anchor, points[i + 1]?.anchor ?? anchor]
    const h = { x: (next.x - prev.x) / 6, y: (next.y - prev.y) / 6, z: (next.z - prev.z) / 6 }
    return {
      anchor,
      in: hin ?? (i > 0 ? { x: anchor.x - h.x, y: anchor.y - h.y, z: anchor.z - h.z } : undefined),
      out: out ?? (i < points.length - 1 ? { x: anchor.x + h.x, y: anchor.y + h.y, z: anchor.z + h.z } : undefined),
      handleMode: handleMode ?? 'asymmetric',
    }
  })
}

export function smoothStroke(raw: Vec3[]): BezierPoint[] {
  const kept = simplify(raw.filter((p, i) => i === 0 || flat(p, raw[i - 1]) >= 0.03), 0.12)
  const pts = kept.length <= MAX_STROKE_POINTS ? kept : Array.from({ length: MAX_STROKE_POINTS }, (_, i) => kept[Math.round((i / (MAX_STROKE_POINTS - 1)) * (kept.length - 1))])
  return autoHandles(pts.map((anchor) => ({ anchor })))
}

export function dropRepeats(points: BezierPoint[]): BezierPoint[] {
  return points.filter((p, i) => i === 0 || Math.hypot(p.anchor.x - points[i - 1].anchor.x, p.anchor.z - points[i - 1].anchor.z) >= 0.03)
}
