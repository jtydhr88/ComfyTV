import * as THREE from 'three'

import { buildLight, isLight } from '@/director3d/lighting'
import type { PropAssetId } from '@/director3d/model'

type Part = [geometry: THREE.BufferGeometry, x: number, y: number, z: number, rx?: number, ry?: number, rz?: number]

const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d)
const cyl = (rt: number, rb: number, h: number, seg = 12) => new THREE.CylinderGeometry(rt, rb, h, seg)
const cone = (r: number, h: number, seg: number) => new THREE.ConeGeometry(r, h, seg)
const sph = (r: number, w: number, h: number) => new THREE.SphereGeometry(r, w, h)
const H = Math.PI / 2
const corners = (x: number, z: number): [number, number][] => [[-x, -z], [x, -z], [-x, z], [x, z]]

const BUILDERS: Record<Exclude<PropAssetId, 'model' | 'image_board' | 'light_point' | 'light_spot'>, () => Part[]> = {
  mesh_cube: () => [[box(0.8, 0.8, 0.8), 0, 0.4, 0]],
  mesh_sphere: () => [[sph(0.45, 32, 18), 0, 0.45, 0]],
  mesh_cylinder: () => [[cyl(0.42, 0.42, 0.9, 32), 0, 0.45, 0]],
  mesh_torus: () => [[new THREE.TorusGeometry(0.34, 0.12, 20, 48), 0, 0.46, 0]],
  mesh_cone: () => [[cone(0.45, 0.9, 32), 0, 0.45, 0]],
  mesh_pyramid: () => [[cone(0.48, 0.9, 4), 0, 0.45, 0, 0, Math.PI / 4, 0]],
  chair: () => [[box(0.44, 0.04, 0.42), 0, 0.48, 0], [box(0.44, 0.4, 0.04), 0, 0.68, -0.2], ...corners(0.18, 0.16).map(([x, z]) => [box(0.04, 0.48, 0.04), x, 0.24, z] as Part)],
  sofa: () => [
    [box(1.4, 0.28, 0.7), 0, 0.14, 0], [box(1.3, 0.18, 0.55), 0, 0.37, 0.05], [box(1.4, 0.5, 0.12), 0, 0.56, -0.3],
    [box(0.14, 0.28, 0.7), -0.63, 0.48, 0], [box(0.14, 0.28, 0.7), 0.63, 0.48, 0],
  ],
  square_table: () => [[box(1.2, 0.06, 0.65), 0, 0.76, 0], ...corners(0.54, 0.27).map(([x, z]) => [box(0.06, 0.72, 0.06), x, 0.36, z] as Part)],
  round_table: () => [[cyl(0.55, 0.55, 0.06, 24), 0, 0.76, 0], [cyl(0.06, 0.06, 0.72), 0, 0.36, 0]],
  wall_2m: () => [[box(2, 2.4, 0.15), 0, 1.2, 0]],
  wall_3m: () => [[box(3, 2.4, 0.15), 0, 1.2, 0]],
  column: () => [[cyl(0.15, 0.18, 2.6), 0, 1.3, 0], [cyl(0.25, 0.2, 0.15), 0, 2.67, 0], [cyl(0.22, 0.22, 0.12), 0, 0.06, 0]],
  staircase: () => Array.from({ length: 5 }, (_, i) => [box(1.2, 0.18, 0.3 * (5 - i)), 0, 0.18 * i + 0.09, (0.3 * (5 - i)) / 2 - 0.75] as Part),
  tree_small: () => [[cyl(0.05, 0.08, 0.7), 0, 0.35, 0], [cone(0.45, 0.48, 8), 0, 0.7, 0], [cone(0.35, 0.48, 8), 0, 1.05, 0], [cone(0.22, 0.48, 8), 0, 1.35, 0]],
  tree_large: () => [[cyl(0.1, 0.15, 1.2), 0, 0.6, 0], [cone(0.8, 0.75, 8), 0, 1.2, 0], [cone(0.62, 0.75, 8), 0, 1.75, 0], [cone(0.44, 0.75, 8), 0, 2.25, 0]],
  rock: () => [[new THREE.DodecahedronGeometry(0.35, 0).scale(1.2, 0.7, 1), 0, 0.25, 0]],
  bush: () => [[sph(0.32, 8, 6), 0, 0.25, 0], [sph(0.24, 8, 6), -0.22, 0.2, 0.1], [sph(0.24, 8, 6), 0.2, 0.2, -0.1]],
  car: () => [
    [box(1.8, 0.5, 0.9), 0, 0.5, 0], [box(1.1, 0.42, 0.82), -0.1, 0.96, 0], [box(0.04, 0.38, 0.75), 0.42, 0.85, 0], [box(0.04, 0.38, 0.75), -0.62, 0.85, 0],
    ...corners(0.62, 0.46).map(([x, z]) => [cyl(0.2, 0.2, 0.12, 16), x, 0.22, z, H, 0, 0] as Part),
  ],
  bicycle: () => [
    [new THREE.TorusGeometry(0.28, 0.04, 8, 24), 0.5, 0.3, 0, 0, H, 0], [new THREE.TorusGeometry(0.28, 0.04, 8, 24), -0.5, 0.3, 0, 0, H, 0],
    [box(1, 0.04, 0.04), 0, 0.5, 0], [box(0.25, 0.04, 0.12), -0.3, 0.65, 0], [box(0.08, 0.04, 0.35), 0.42, 0.72, 0],
  ],
  streetlamp: () => [[cyl(0.04, 0.06, 3.2), 0, 1.6, 0], [box(0.6, 0.04, 0.04), 0.3, 3.22, 0], [sph(0.12, 10, 8), 0.6, 3.22, 0]],
  bench: () => [[box(1.4, 0.06, 0.4), 0, 0.44, 0], [box(1.4, 0.36, 0.06), 0, 0.62, -0.18], [box(0.06, 0.42, 0.35), -0.6, 0.21, 0], [box(0.06, 0.42, 0.35), 0.6, 0.21, 0]],
  trash_bin: () => [[cyl(0.18, 0.15, 0.6), 0, 0.3, 0], [cyl(0.19, 0.19, 0.05), 0, 0.62, 0]],
  arrow: () => [[box(0.6, 0.08, 0.18), -0.15, 0.04, 0], [cone(0.18, 0.3, 4), 0.3, 0.04, 0, 0, 0, -H]],
  area_marker: () => [[new THREE.RingGeometry(0.45, 0.5, 36), 0, 0.01, 0, -H, 0, 0], [cyl(0.015, 0.015, 1.2), 0, 0.6, 0], [sph(0.06, 10, 8), 0, 1.26, 0]],
}

export function buildProp(assetId: PropAssetId, material: THREE.Material, image?: THREE.Texture): THREE.Group {
  const group = new THREE.Group()
  if (assetId === 'image_board') {
    const face = image ? new THREE.MeshBasicMaterial({ map: image, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ color: '#888888', roughness: 0.5 })
    group.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 0.7), face).translateY(1.5), new THREE.Mesh(box(0.04, 1.5, 0.04), material).translateY(0.75))
    return group
  }
  if (assetId === 'model') return group
  if (isLight(assetId)) return buildLight(assetId, material)
  for (const [geometry, x, y, z, rx = 0, ry = 0, rz = 0] of BUILDERS[assetId]()) {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    mesh.rotation.set(rx, ry, rz)
    group.add(mesh)
  }
  return group
}
