import { applyTransform, shown } from '@/director3d/edit'
import type { TransformChange } from '@/director3d/engine'
import { blendAngles, gaitAngles, gaitSway } from '@/director3d/gait'
import { groundMoves } from '@/director3d/ground'
import type { Composition, Vec3 } from '@/director3d/model'
import { expandGroups } from '@/director3d/selection'
import { useDirector } from '@/director3d/store'

type Dir = 'forward' | 'backward' | 'left' | 'right'

const KEYS: Record<string, Dir> = { arrowup: 'forward', arrowdown: 'backward', arrowleft: 'left', arrowright: 'right' }
const CODES: Record<string, Dir> = { Numpad8: 'forward', Numpad2: 'backward', Numpad4: 'left', Numpad6: 'right' }
const MAX_STEP = 0.05
const BLEND_MS = 180
const r3 = (n: number) => Math.round(n * 1000) / 1000

export const walkDir = (e: { key: string; code: string; ctrlKey: boolean; metaKey: boolean }): Dir | null =>
  e.ctrlKey || e.metaKey ? null : KEYS[e.key.toLowerCase()] ?? CODES[e.code] ?? null

export function heading(dirs: Iterable<Dir>, eye: Vec3, target: Vec3): { x: number; z: number } | null {
  const len = Math.hypot(target.x - eye.x, target.z - eye.z)
  const f = len > 1e-4 ? { x: (target.x - eye.x) / len, z: (target.z - eye.z) / len } : { x: 0, z: 1 }
  let x = 0
  let z = 0
  for (const d of dirs) {
    const [sx, sz] = d === 'forward' ? [f.x, f.z] : d === 'backward' ? [-f.x, -f.z] : d === 'right' ? [-f.z, f.x] : [f.z, -f.x]
    x += sx
    z += sz
  }
  const n = Math.hypot(x, z)
  return n > 1e-4 ? { x: x / n, z: z / n } : null
}

export function walkStep(c: Composition, ids: string[], dir: { x: number; z: number }, pace: number, dt: number): TransformChange[] {
  const speed = pace * Math.max(0.1, c.environment.sceneScale / 3) * Math.min(dt, MAX_STEP)
  const yaw = r3((Math.atan2(dir.x, dir.z) * 180) / Math.PI)
  return c.characters.filter((e) => ids.includes(e.id) && !e.locked).map((e) => {
    const step = speed * Math.max(0.1, Math.abs(e.uniformScale) * Math.abs(e.scale.y))
    return { id: e.id, position: { x: r3(e.position.x + dir.x * step), y: e.position.y, z: r3(e.position.z + dir.z * step) }, rotation: { ...e.rotation, y: yaw } }
  })
}

const held = new Set<Dir>()
let pace = 3.8
let last: TransformChange[] = []
let hook: ((dt: number) => void) | null = null
let started = 0

function frame(dt: number) {
  const { engine, selected } = useDirector.getState()
  const view = engine?.viewCamera()
  const dir = view && heading(held, view.position, view.lookAt)
  if (!engine || !dir || engine.gizmo.dragging) return
  const c = shown()
  const from = (id: string) => c.characters.find((e) => e.id === id)?.position
  last = groundMoves(c, walkStep(c, expandGroups(c, selected), dir, pace, dt), (x, z, y) => engine.groundAt(x, z, y), from)
  if (!last.length) return
  applyTransform(last, true)
  const now = performance.now()
  const gait = gaitAngles(now / 1000)
  const k = Math.min(1, (now - started) / BLEND_MS)
  for (const e of shown().characters) if (last.some((m) => m.id === e.id)) engine.setPose(e.id, blendAngles(e.jointAngles, gait, k), gaitSway(now / 1000))
}

export function walkDown(dir: Dir, e: { shiftKey: boolean; altKey: boolean }) {
  held.add(dir)
  pace = e.shiftKey ? 6.4 : e.altKey ? 1.3 : 3.8
  const engine = useDirector.getState().engine
  if (!engine || hook) return
  started = performance.now()
  hook = frame
  engine.frameHooks.add(hook)
}

export function walkUp(dir: Dir | null) {
  if (dir) held.delete(dir)
  else held.clear()
  if (held.size || !hook) return
  const engine = useDirector.getState().engine
  engine?.frameHooks.delete(hook)
  hook = null
  if (last.length) applyTransform(last, false)
  for (const e of shown().characters) if (last.some((m) => m.id === e.id)) engine?.setPose(e.id, e.jointAngles)
  last = []
}
