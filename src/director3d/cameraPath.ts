import type { BezierPoint, CameraKey, MotionPath, Vec3 } from '@/director3d/model'
import { anchorTimes, retime } from '@/director3d/pathKeys'
import { bezierPointsOf, makePath } from '@/director3d/paths'

const same = (a: Vec3, b: Vec3) => Math.abs(a.x - b.x) <= 1e-3 && Math.abs(a.y - b.y) <= 1e-3 && Math.abs(a.z - b.z) <= 1e-3
const vertex = (anchors: Vec3[]): BezierPoint[] => anchors.map((anchor) => ({ anchor, handleMode: 'vertex' }))

export function arcPoints(anchors: Vec3[], center: Vec3): BezierPoint[] | null {
  if (anchors.length < 3) return null
  const angles: number[] = []
  const radii: number[] = []
  for (const a of anchors) {
    const r = Math.hypot(a.x - center.x, a.z - center.z)
    if (r <= 0.03) return null
    let angle = Math.atan2(a.z - center.z, a.x - center.x)
    const prev = angles.at(-1)
    if (prev !== undefined) {
      while (angle - prev > Math.PI) angle -= 2 * Math.PI
      while (angle - prev <= -Math.PI) angle += 2 * Math.PI
    }
    angles.push(angle)
    radii.push(r)
  }
  const sweep = Math.abs(angles.at(-1)! - angles[0])
  if (sweep < 0.45 * Math.PI || sweep > 2.1 * Math.PI) return null
  const points: BezierPoint[] = anchors.map((anchor) => ({ anchor, handleMode: 'symmetric' }))
  for (let i = 0; i < points.length - 1; i++) {
    const d = angles[i + 1] - angles[i]
    if (Math.abs(d) <= 1e-6) continue
    const k = (4 / 3) * Math.tan(d / 4)
    const [a, b] = [points[i].anchor, points[i + 1].anchor]
    const rise = (b.y - a.y) / 3
    points[i].out = { x: a.x - Math.sin(angles[i]) * k * radii[i], y: a.y + rise, z: a.z + Math.cos(angles[i]) * k * radii[i] }
    points[i + 1].in = { x: b.x + Math.sin(angles[i + 1]) * k * radii[i + 1], y: b.y - rise, z: b.z - Math.cos(angles[i + 1]) * k * radii[i + 1] }
  }
  return points
}

const steadyAim = (keys: CameraKey[]) => {
  const aim = keys.find((k) => k.lookAt)?.lookAt
  return aim && keys.every((k) => !k.lookAt || same(k.lookAt, aim)) ? aim : undefined
}

export function keyPath(keys: CameraKey[], curve: boolean, name: string, offset?: Vec3): MotionPath | undefined {
  const keyed = keys.filter((k) => k.position).sort((a, b) => a.time - b.time)
  if (keyed.length < 2) return undefined
  const o = offset ?? { x: 0, y: 0, z: 0 }
  const anchors = keyed.map((k) => ({ x: k.position!.x - o.x, y: k.position!.y - o.y, z: k.position!.z - o.z }))
  const aim = curve ? steadyAim(keyed) : undefined
  const points = (aim && arcPoints(anchors, { x: aim.x - o.x, y: aim.y - o.y, z: aim.z - o.z })) || vertex(anchors)
  const path = { ...makePath(points, keyed[0].time, Math.max(keyed[0].time + 0.1, keyed.at(-1)!.time), name), orientToPath: false, offset }
  return retime(path, keyed.map((k) => k.time))
}

export function joinPaths(head: MotionPath, tail: MotionPath): MotionPath {
  const [a, b] = [bezierPointsOf(head), bezierPointsOf(tail)]
  const [last, first] = [a.at(-1)!, b[0]]
  const joined = same(last.anchor, first.anchor)
  const points = joined ? [...a.slice(0, -1), { ...last, out: first.out, handleMode: first.out ? first.handleMode : last.handleMode }, ...b.slice(1)] : [...a, ...b]
  const times = [...anchorTimes(head), ...anchorTimes(tail).slice(joined ? 1 : 0)]
  const start = Math.min(head.start, tail.start)
  const end = Math.max(head.end, tail.end)
  return retime({ ...head, enabled: true, orientToPath: false, start, end, points: points.map((p) => p.anchor), bezierPoints: points }, times)
}
