import { newId, type BezierPoint, type MotionPath, type Vec3 } from '@/director3d/model'

export type PathShape = 'ring' | 'line' | 'rectangle'
export type AnchorMode = NonNullable<BezierPoint['handleMode']>

export const ANCHOR_MODES: AnchorMode[] = ['vertex', 'symmetric', 'asymmetric']

export const MAX_PENCIL_POINTS = 360
const STEPS = 96
const KAPPA = 1.1045694996

const add = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z })
const sub = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z })
const mul = (a: Vec3, k: number): Vec3 => ({ x: a.x * k, y: a.y * k, z: a.z * k })
const mix = (a: Vec3, b: Vec3, k: number): Vec3 => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k })
const dist = (a: Vec3, b: Vec3) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
const right = (d: Vec3): Vec3 => ({ x: d.z, y: 0, z: -d.x })

function bezier(a: Vec3, b: Vec3, c: Vec3, d: Vec3, t: number): Vec3 {
  const ab = mix(a, b, t)
  const bc = mix(b, c, t)
  const cd = mix(c, d, t)
  return mix(mix(ab, bc, t), mix(bc, cd, t), t)
}

const segment = (p: BezierPoint[], i: number) => [p[i].anchor, p[i].out ?? p[i].anchor, p[i + 1].in ?? p[i + 1].anchor, p[i + 1].anchor] as const

export function bezierPointsOf(path: MotionPath): BezierPoint[] {
  return path.bezierPoints?.length ? path.bezierPoints : path.points.map((anchor) => ({ anchor, handleMode: 'vertex' }))
}

interface Sample { segment: number; t: number; distance: number; position: Vec3 }

const tables = new WeakMap<BezierPoint[], Sample[]>()

function table(points: BezierPoint[]): Sample[] {
  let out = tables.get(points)
  if (out) return out
  out = [{ segment: 0, t: 0, distance: 0, position: points[0].anchor }]
  let total = 0
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, d] = segment(points, i)
    let prev = a
    for (let s = 1; s <= STEPS; s++) {
      const p = bezier(a, b, c, d, s / STEPS)
      total += dist(prev, p)
      out.push({ segment: i, t: s / STEPS, distance: total, position: p })
      prev = p
    }
  }
  tables.set(points, out)
  return out
}

function locate(points: BezierPoint[], ratio: number): { segment: number; t: number } {
  const timed = points.filter((p) => Number.isFinite(p.timeRatio)).length >= 2
  if (timed) {
    const last = points.length - 1
    const ratios = points.map((p, i) => Math.min(1, Math.max(0, p.timeRatio ?? i / last)))
    if (ratio <= ratios[0]) return { segment: 0, t: 0 }
    for (let i = 0; i < last; i++) {
      if (ratio <= ratios[i + 1] || i === last - 1) {
        const local = Math.min(1, Math.max(0, (ratio - ratios[i]) / Math.max(ratios[i + 1] - ratios[i], 1e-8)))
        return { segment: i, t: segmentT(points, i, local) }
      }
    }
  }
  const rows = table(points)
  const target = Math.min(1, Math.max(0, ratio)) * rows.at(-1)!.distance
  let lo = 0
  let hi = rows.length - 1
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (rows[mid].distance < target) lo = mid + 1
    else hi = mid
  }
  const b = rows[lo]
  const a = rows[Math.max(0, lo - 1)]
  if (a.segment !== b.segment) return { segment: b.segment, t: b.t }
  const k = Math.min(1, Math.max(0, (target - a.distance) / Math.max(b.distance - a.distance, 1e-8)))
  return { segment: b.segment, t: a.t + (b.t - a.t) * k }
}

function segmentT(points: BezierPoint[], i: number, ratio: number): number {
  const [a, b, c, d] = segment(points, i)
  const lengths = [0]
  let prev = a
  for (let s = 1; s <= STEPS; s++) {
    const p = bezier(a, b, c, d, s / STEPS)
    lengths.push(lengths[s - 1] + dist(prev, p))
    prev = p
  }
  const target = ratio * lengths[STEPS]
  const s = lengths.findIndex((l) => l >= target)
  if (s <= 0) return 0
  return (s - 1 + (target - lengths[s - 1]) / Math.max(lengths[s] - lengths[s - 1], 1e-8)) / STEPS
}

export interface PathSample { position: Vec3; yaw: number }

export function samplePath(path: MotionPath, ratio: number): PathSample | null {
  const points = bezierPointsOf(path)
  if (points.length < 2) return null
  const { segment: i, t } = locate(points, ratio)
  const [a, b, c, d] = segment(points, i)
  const u = 1 - t
  let tangent = add(add(mul(sub(b, a), 3 * u * u), mul(sub(c, b), 6 * u * t)), mul(sub(d, c), 3 * t * t))
  if (Math.hypot(tangent.x, tangent.z) < 1e-6) tangent = sub(d, a)
  return { position: bezier(a, b, c, d, t), yaw: (Math.atan2(tangent.x, tangent.z) * 180) / Math.PI }
}

export function polyline(path: MotionPath): Vec3[] {
  const points = bezierPointsOf(path)
  if (points.length < 2) return points.map((p) => p.anchor)
  return table(points).map((s) => s.position)
}

function flat(direction: Vec3 | undefined): Vec3 | null {
  if (!direction) return null
  const len = Math.hypot(direction.x, direction.z)
  return len <= 1e-4 ? null : { x: direction.x / len, y: 0, z: direction.z / len }
}

export function shapePoints(shape: PathShape, center: Vec3, origin?: Vec3, facing?: Vec3): BezierPoint[] {
  const dir = flat(facing)
  if (origin && dir) {
    const side = right(dir)
    if (shape === 'ring') {
      const h = mul(dir, KAPPA)
      const hs = mul(side, KAPPA)
      const c = add(origin, mul(side, -2))
      const p1 = add(c, mul(dir, 2))
      const p2 = add(c, mul(side, -2))
      const p3 = add(c, mul(dir, -2))
      return [
        { anchor: origin, in: sub(origin, h), out: add(origin, h), handleMode: 'symmetric' },
        { anchor: p1, in: add(p1, hs), out: sub(p1, hs), handleMode: 'symmetric' },
        { anchor: p2, in: add(p2, h), out: sub(p2, h), handleMode: 'symmetric' },
        { anchor: p3, in: sub(p3, hs), out: add(p3, hs), handleMode: 'symmetric' },
        { anchor: origin, in: sub(origin, h), handleMode: 'symmetric' },
      ]
    }
    if (shape === 'rectangle') {
      const s = mul(side, 4)
      const a = add(origin, mul(dir, 3))
      return [origin, a, add(a, s), add(origin, s), origin].map((anchor) => ({ anchor, handleMode: 'vertex' }))
    }
    return [origin, add(origin, mul(dir, 4))].map((anchor) => ({ anchor, handleMode: 'vertex' }))
  }
  const at = (x: number, z: number) => add(center, { x, y: 0, z })
  if (shape === 'ring') {
    const k = KAPPA
    const [e, s, w, n] = [at(2, 0), at(0, 2), at(-2, 0), at(0, -2)]
    return [
      { anchor: e, in: add(e, { x: 0, y: 0, z: -k }), out: add(e, { x: 0, y: 0, z: k }), handleMode: 'symmetric' },
      { anchor: s, in: add(s, { x: k, y: 0, z: 0 }), out: add(s, { x: -k, y: 0, z: 0 }), handleMode: 'symmetric' },
      { anchor: w, in: add(w, { x: 0, y: 0, z: k }), out: add(w, { x: 0, y: 0, z: -k }), handleMode: 'symmetric' },
      { anchor: n, in: add(n, { x: -k, y: 0, z: 0 }), out: add(n, { x: k, y: 0, z: 0 }), handleMode: 'symmetric' },
      { anchor: e, in: add(e, { x: 0, y: 0, z: -k }), handleMode: 'symmetric' },
    ]
  }
  if (shape === 'rectangle') return [at(-2, -1.5), at(2, -1.5), at(2, 1.5), at(-2, 1.5), at(-2, -1.5)].map((anchor) => ({ anchor, handleMode: 'vertex' }))
  return [at(-2, 0), at(2, 0)].map((anchor) => ({ anchor, handleMode: 'vertex' }))
}

export function makePath(points: BezierPoint[], start: number, end: number, name?: string, id = newId()): MotionPath {
  return { id, name, enabled: true, start, end, points: points.map((p) => p.anchor), bezierPoints: points, orientToPath: true }
}

export function lineSpot(points: BezierPoint[], index: number): { segment: number; t: number } {
  const rows = table(points)
  const b = rows[Math.min(index + 1, rows.length - 1)]
  const a = rows[Math.min(index, rows.length - 1)]
  return { segment: b.segment, t: ((a.segment === b.segment ? a.t : 0) + b.t) / 2 }
}

export function anchorRatio(points: BezierPoint[], index: number): number {
  if (points.filter((p) => Number.isFinite(p.timeRatio)).length >= 2) return Math.min(1, Math.max(0, points[index].timeRatio ?? index / (points.length - 1)))
  const rows = table(points)
  return rows[index * STEPS].distance / Math.max(rows.at(-1)!.distance, 1e-8)
}

export function splitAt(points: BezierPoint[], i: number, t: number): { points: BezierPoint[]; index: number } {
  const [a, b, c, d] = segment(points, i)
  const ab = mix(a, b, t)
  const bc = mix(b, c, t)
  const cd = mix(c, d, t)
  const abc = mix(ab, bc, t)
  const bcd = mix(bc, cd, t)
  const [ra, rb] = [points[i].timeRatio, points[i + 1].timeRatio]
  const timeRatio = ra !== undefined && rb !== undefined ? ra + (rb - ra) * t : undefined
  const inserted: BezierPoint = { anchor: mix(abc, bcd, t), in: abc, out: bcd, handleMode: 'asymmetric', timeRatio }
  const next = [...points.slice(0, i), { ...points[i], out: ab }, inserted, { ...points[i + 1], in: cd }, ...points.slice(i + 2)]
  return { points: next, index: i + 1 }
}

export function moveHandle(point: BezierPoint, role: 'anchor' | 'in' | 'out', to: Vec3): BezierPoint {
  if (role === 'anchor') {
    const delta = sub(to, point.anchor)
    return { ...point, anchor: to, in: point.in && add(point.in, delta), out: point.out && add(point.out, delta) }
  }
  const other = role === 'in' ? 'out' : 'in'
  const mode = point.handleMode ?? 'vertex'
  const next = { ...point, [role]: to }
  if (mode === 'symmetric') next[other] = sub(point.anchor, sub(to, point.anchor))
  else if (mode === 'vertex' && point[other]) {
    const len = dist(point[other]!, point.anchor)
    const away = sub(point.anchor, to)
    const l = Math.hypot(away.x, away.y, away.z) || 1
    next[other] = add(point.anchor, mul(away, len / l))
  }
  return next
}

const third = (from: Vec3, to: Vec3) => mix(from, to, 1 / 3)
const mirror = (anchor: Vec3, h: Vec3) => sub(mul(anchor, 2), h)

export function setAnchorMode(points: BezierPoint[], index: number, mode: NonNullable<BezierPoint['handleMode']>): BezierPoint[] {
  return points.map((p, i) => {
    if (i !== index) return p
    if (mode === 'vertex') return { ...p, handleMode: mode, in: undefined, out: undefined }
    const prev = points[i - 1]
    const next = points[i + 1]
    const h = p.in ?? (prev && third(p.anchor, prev.anchor))
    const o = p.out ?? (next && third(p.anchor, next.anchor))
    if (mode === 'symmetric' && o && prev) return { ...p, handleMode: mode, in: mirror(p.anchor, o), out: o }
    if (mode === 'symmetric' && h && next) return { ...p, handleMode: mode, in: h, out: mirror(p.anchor, h) }
    return { ...p, handleMode: mode, in: h, out: o }
  })
}
