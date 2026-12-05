import type { BezierPoint, MotionPath, Vec3 } from '@/director3d/model'
import { anchorRatio, bezierPointsOf, moveHandle, splitAt } from '@/director3d/paths'
import { upsertKey } from '@/director3d/timeline'

type PositionKey = { time: number; position?: Vec3 }

const ZERO = { x: 0, y: 0, z: 0 }
const r3 = (v: number) => Math.round(v * 1000) / 1000
const r6 = (v: number) => Math.round(v * 1e6) / 1e6
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const same = (a: Vec3, b: Vec3) => Math.abs(a.x - b.x) < 1e-3 && Math.abs(a.y - b.y) < 1e-3 && Math.abs(a.z - b.z) < 1e-3

export const isClosed = (points: BezierPoint[]) => points.length > 2 && same(points[0].anchor, points[points.length - 1].anchor)

export const anchorTimes = (path: MotionPath) => {
  const points = bezierPointsOf(path)
  return points.map((_, i) => r3(path.start + (path.end - path.start) * anchorRatio(points, i)))
}

export const positionTimes = (keys: PositionKey[]) => keys.filter((k) => k.position).map((k) => k.time).sort((a, b) => a - b)

function timed(path: MotionPath, points: BezierPoint[], ratios: number[]): MotionPath {
  let floor = 0
  const next = points.map((p, i) => ({ ...p, timeRatio: (floor = r6(Math.max(floor, clamp01(ratios[i])))) }))
  return { ...path, bezierPoints: next, points: next.map((p) => p.anchor) }
}

export function retime(path: MotionPath, times: number[]): MotionPath {
  const points = bezierPointsOf(path)
  if (points.length < 2 || times.length < 2) return path
  const old = anchorTimes(path)
  const start = Math.min(path.start, times[0])
  const end = Math.max(path.end, times[times.length - 1])
  const span = Math.max(end - start, 1e-6)
  return timed({ ...path, start, end }, points, points.map((_, i) => ((times[i] ?? old[i]) - start) / span))
}

export function placeAt(path: MotionPath, time: number, position: Vec3, baseY: number): MotionPath {
  let points = bezierPointsOf(path)
  if (points.length < 2) return path
  const span = Math.max(path.end - path.start, 1e-6)
  const ratio = clamp01((time - path.start) / span)
  const o = path.offset ?? ZERO
  const to = { x: r3(position.x - o.x), y: r3(position.y - baseY - o.y), z: r3(position.z - o.z) }
  let ratios = points.map((_, i) => anchorRatio(points, i))
  let index = ratios.findIndex((r) => Math.abs(r - ratio) <= 0.05 / span)
  if (index < 0) {
    let i = 0
    while (i < ratios.length - 2 && ratios[i + 1] <= ratio) i++
    const split = splitAt(points, i, clamp01((ratio - ratios[i]) / Math.max(ratios[i + 1] - ratios[i], 1e-6)))
    ;[points, index, ratios] = [split.points, split.index, [...ratios.slice(0, i + 1), ratio, ...ratios.slice(i + 1)]]
  }
  return timed(path, moveAnchor(points, index, to), ratios)
}

export function moveAnchor(points: BezierPoint[], index: number, to: Vec3): BezierPoint[] {
  const ends = isClosed(points) && (index === 0 || index === points.length - 1)
  return points.map((p, i) => (i === index || (ends && (i === 0 || i === points.length - 1)) ? moveHandle(p, 'anchor', to) : p))
}

export function pathKeys<K extends PositionKey>(keys: K[], path: MotionPath, baseY: number): K[] {
  const o = path.offset ?? ZERO
  const times = anchorTimes(path)
  const rest = keys
    .map((k) => (k.position ? { ...k, position: undefined } : k))
    .filter((k) => Object.entries(k).some(([f, v]) => f !== 'time' && v !== undefined))
  return bezierPointsOf(path).reduce(
    (acc, p, i) => upsertKey(acc, { time: times[i], position: { x: r3(p.anchor.x + o.x), y: r3(baseY + p.anchor.y + o.y), z: r3(p.anchor.z + o.z) } } as K),
    rest,
  )
}
