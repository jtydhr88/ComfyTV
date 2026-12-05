import type { Composition, PropAssetId } from '@/director3d/model'
import { r3 } from '@/director3d/agent/placement'

const RADIUS: Partial<Record<PropAssetId, number>> = {
  mesh_cube: 0.5, mesh_sphere: 0.5, mesh_cylinder: 0.4, chair: 0.4, sofa: 0.9, square_table: 0.6, round_table: 0.6, wall_2m: 1, wall_3m: 1.5, column: 0.3,
  staircase: 0.9, tree_large: 0.5, rock: 0.45, bush: 0.45, car: 1.2, bicycle: 0.6, streetlamp: 0.15, bench: 0.8, trash_bin: 0.25,
}
const SEATS = new Set<PropAssetId>(['chair', 'sofa', 'bench'])
const FLAT = new Set<PropAssetId>(['arrow', 'area_marker', 'image_board'])

export function overlaps(c: Composition, touched: Set<string>): string[] {
  if (!touched.size) return []
  const bodies = [
    ...c.characters.map((e) => ({
      id: e.id,
      label: e.label || e.id,
      kind: 'character',
      asset: undefined as PropAssetId | undefined,
      position: e.position,
      radius: 0.4 * (e.uniformScale ?? 1),
    })),
    ...c.props.filter((p) => !FLAT.has(p.assetId)).map((p) => ({
      id: p.id,
      label: p.label || p.id,
      kind: 'prop',
      asset: p.assetId,
      position: p.position,
      radius: (RADIUS[p.assetId] ?? 0.5) * (p.uniformScale ?? 1),
    })),
  ]
  const out: string[] = []
  for (let a = 0; a < bodies.length && out.length < 5; a++) {
    for (let b = a + 1; b < bodies.length && out.length < 5; b++) {
      const [p, q] = [bodies[a], bodies[b]]
      if ((!touched.has(p.id) && !touched.has(q.id)) || (p.kind === 'prop' && q.kind === 'prop')) continue
      const prop = p.kind === 'prop' ? p : q.kind === 'prop' ? q : undefined
      if (prop?.asset && SEATS.has(prop.asset)) continue
      const d = Math.hypot(p.position.x - q.position.x, p.position.z - q.position.z)
      if (d >= (p.radius + q.radius) * 0.75) continue
      const who = !prop ? `characters "${p.label}" and "${q.label}"` : `character "${(p.kind === 'character' ? p : q).label}" and prop "${prop.label}"`
      out.push(
        `Placement overlap: ${who} are ~${r3(d)} world units apart but their bodies span ~${r3(p.radius + q.radius)} — they will visibly intersect. `
          + 'Respace with update ops (keep >= 0.25 stage units between entity centers).',
      )
    }
  }
  return out
}
