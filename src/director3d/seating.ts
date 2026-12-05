import type { Character, Prop, PropAssetId, Vec3 } from '@/director3d/model'

const D2R = Math.PI / 180

export const SEATS: Partial<Record<PropAssetId, { top: number; width: number; depth: number; front: number }>> = {
  chair: { top: 0.5, width: 0.44, depth: 0.42, front: 0 },
  sofa: { top: 0.46, width: 1.3, depth: 0.55, front: 0.17 },
  bench: { top: 0.47, width: 1.4, depth: 0.4, front: 0 },
}


export function seatPlace(seat: Prop): { position: Vec3; rotation: Vec3 } {
  const a = seat.rotation.y * D2R
  const forward = (SEATS[seat.assetId]?.front ?? 0) * seat.scale.z * (seat.uniformScale ?? 1)
  return { position: { x: seat.position.x + Math.sin(a) * forward, y: 0, z: seat.position.z + Math.cos(a) * forward }, rotation: { x: 0, y: seat.rotation.y, z: 0 } }
}

export function seatUnder(ch: Pick<Character, 'pose' | 'position'>, props: Prop[]): number | undefined {
  if (ch.pose !== 'sit') return undefined
  for (const p of props) {
    const seat = SEATS[p.assetId]
    if (!seat || p.visible === false) continue
    const k = p.uniformScale ?? 1
    const [dx, dz, a] = [ch.position.x - p.position.x, ch.position.z - p.position.z, p.rotation.y * D2R]
    const across = dx * Math.cos(a) - dz * Math.sin(a)
    const along = dx * Math.sin(a) + dz * Math.cos(a)
    if (Math.abs(across) <= (seat.width / 2) * p.scale.x * k && Math.abs(along) <= (seat.depth / 2) * p.scale.z * k) return p.position.y + seat.top * p.scale.y * k
  }
  return undefined
}
