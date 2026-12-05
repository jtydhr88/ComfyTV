import * as THREE from 'three'

import type { MotionPath, Vec3 } from '@/director3d/model'
import { bezierPointsOf } from '@/director3d/paths'

const r3 = (v: number) => Math.round(v * 1000) / 1000 + 0

function mapPath(path: MotionPath, f: (p: Vec3) => Vec3): MotionPath {
  const at = (p: Vec3) => {
    const q = f(p)
    return { x: r3(q.x), y: r3(q.y), z: r3(q.z) }
  }
  const points = bezierPointsOf(path).map((b) => ({ ...b, anchor: at(b.anchor), in: b.in && at(b.in), out: b.out && at(b.out) }))
  return { ...path, bezierPoints: points, points: points.map((b) => b.anchor) }
}

export function pathCenter(path: MotionPath): Vec3 {
  const all = bezierPointsOf(path).flatMap((b) => [b.anchor, b.in, b.out].filter((p): p is Vec3 => !!p))
  const mid = (k: keyof Vec3) => r3((Math.min(...all.map((p) => p[k])) + Math.max(...all.map((p) => p[k]))) / 2)
  return all.length ? { x: mid('x'), y: mid('y'), z: mid('z') } : { x: 0, y: 0, z: 0 }
}

export function pathHeading(path: MotionPath): number {
  const points = bezierPointsOf(path)
  const [a, b] = [points[0]?.anchor, points.at(-1)?.anchor]
  if (!a || !b || Math.hypot(b.x - a.x, b.z - a.z) < 1e-3) return 0
  return Math.round((Math.atan2(b.x - a.x, b.z - a.z) * 1800) / Math.PI) / 10
}

export const movePath = (path: MotionPath, d: Vec3) => mapPath(path, (p) => ({ x: p.x + d.x, y: p.y + d.y, z: p.z + d.z }))

export function turnPath(path: MotionPath, degrees: Vec3): MotionPath {
  const c = pathCenter(path)
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...([degrees.x, degrees.y, degrees.z].map(THREE.MathUtils.degToRad) as [number, number, number])))
  return mapPath(path, (p) => new THREE.Vector3(p.x - c.x, p.y - c.y, p.z - c.z).applyQuaternion(q).add(new THREE.Vector3(c.x, c.y, c.z)))
}

export function scalePath(path: MotionPath, k: Vec3): MotionPath {
  const c = pathCenter(path)
  return mapPath(path, (p) => ({ x: c.x + (p.x - c.x) * k.x, y: c.y + (p.y - c.y) * k.y, z: c.z + (p.z - c.z) * k.z }))
}
