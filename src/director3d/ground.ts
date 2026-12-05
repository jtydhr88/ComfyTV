import type { TransformChange } from '@/director3d/gizmo'
import type { Composition, Vec3 } from '@/director3d/model'

type GroundAt = (x: number, z: number, y: number) => number | null

const r3 = (n: number) => Math.round(n * 1000) / 1000

export function snapsToGround(c: Composition, id: string): boolean {
  const space = c.environment.space
  if (!space || (space.kind === 'splat' && !space.groundSnap)) return false
  const person = c.characters.find((e) => e.id === id)
  return person ? !!person.panoramaGroundSnapEnabled : space.kind === 'splat' && c.props.some((e) => e.id === id)
}

export const snapByDefault = (c: Composition) => !!c.environment.space && (c.environment.space.kind === 'mesh' || c.environment.space.groundSnap)

export function groundMoves(c: Composition, changes: TransformChange[], ground: GroundAt, from: (id: string) => Vec3 | undefined): TransformChange[] {
  const splat = c.environment.space?.kind === 'splat'
  return changes.map((ch) => {
    const p = ch.position
    const start = from(ch.id)
    if (!p || !start || !snapsToGround(c, ch.id)) return ch
    const below = splat ? ground(start.x, start.z, start.y) : 0
    const y = below === null ? null : ground(p.x, p.z, p.y)
    return y === null ? ch : { ...ch, position: { ...p, y: r3(splat ? y + start.y - below! : y) } }
  })
}
