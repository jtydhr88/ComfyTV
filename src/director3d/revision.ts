import type { Camera, Composition, Vec3 } from '@/director3d/model'

const round = (n: number) => Math.round(n * 1000) / 1000

function stable(value: unknown): unknown {
  if (typeof value === 'number') return round(value)
  if (Array.isArray(value)) return value.map(stable)
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().filter((k) => (value as Record<string, unknown>)[k] !== undefined).map((k) => [k, stable((value as Record<string, unknown>)[k])]))
  }
  return value
}

function stableSerialize(c: Composition): string {
  const { previewImageUrl: _, ...rest } = c as Composition & { previewImageUrl?: string }
  return JSON.stringify(stable({ ...rest, cameras: rest.cameras.map(({ screenshots: __, ...cam }) => cam) }))
}

function fnv(text: string, seed: number): string {
  let h = seed >>> 0
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619) >>> 0
  }
  return h.toString(16).padStart(8, '0')
}

export function sceneRevision(c: Composition): string {
  const text = stableSerialize(c)
  return `r_${fnv(text, 2166136261)}${fnv(text, 2654435769)}`
}

const ASSET_NAMES: Record<string, string> = {
  mesh_cube: 'cube',
  mesh_sphere: 'sphere',
  mesh_cylinder: 'cylinder',
  tree_large: 'tree',
  streetlamp: 'street_lamp',
  trash_bin: 'trash_can',
  arrow: 'arrow_marker',
}

const stage = (p: Vec3) => ({ x: round(p.x / 4), z: round((2 - p.z) / 4) })

const wrap = (deg: number) => ((((deg + 180) % 360) + 360) % 360) - 180

function facing(yaw: number, from: Vec3, camera: Vec3 | undefined): string {
  if (!camera) return 'camera'
  const d = wrap(yaw - (Math.atan2(camera.x - from.x, camera.z - from.z) * 180) / Math.PI)
  if (Math.abs(d) <= 45) return 'camera'
  if (Math.abs(d) >= 135) return 'away'
  return d > 0 ? 'right' : 'left'
}

export function targetPoint(c: Composition, id: string): Vec3 | null {
  const ch = c.characters.find((e) => e.id === id)
  if (ch) return { ...ch.position, y: ch.position.y + 1.2 }
  const prop = c.props.find((e) => e.id === id)
  if (prop) return { ...prop.position, y: prop.position.y + 0.5 }
  const empty = c.emptyObjects.find((e) => e.id === id)
  if (empty) return empty.position
  const group = c.characterGroups.find((g) => g.id === id)
  if (!group) return null
  const points = group.members.map((m) => targetPoint(c, m.id)).filter((p): p is Vec3 => !!p)
  if (!points.length) return null
  const sum = points.reduce((a, p) => ({ x: a.x + p.x, y: a.y + p.y, z: a.z + p.z }), { x: 0, y: 0, z: 0 })
  return { x: sum.x / points.length, y: sum.y / points.length, z: sum.z / points.length }
}

function shot(c: Composition, cam: Camera) {
  const target = (cam.lookAtTarget && cam.lookAtTarget !== '__none__' ? targetPoint(c, cam.lookAtTarget) : null) ?? cam.lookAt
  const [dx, dy, dz] = [cam.position.x - target.x, cam.position.y - target.y, cam.position.z - target.z]
  const dist = Math.hypot(dx, dy, dz)
  const size = dist < 2 ? 'closeup' : dist < 3.2 ? 'close' : dist < 5 ? 'medium' : dist < 7.5 ? 'full' : 'long'
  const angle = dy > 3 ? 'bird_eye' : dy < -0.5 ? 'worm_eye' : 'level'
  const side = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'right' : 'left') : dz >= 0 ? 'front' : 'back'
  return { shot_size: size, angle, side }
}

export function summarizeScene(c: Composition) {
  const main = c.cameras[0]?.position
  const env = c.environment
  return {
    characters: c.characters.map((ch) => ({
      id: ch.id,
      label: ch.label,
      body: ch.animalType ?? ch.bodyType,
      at: stage(ch.position),
      facing: facing(ch.rotation.y, ch.position, main),
      pose: ch.pose,
      scale: ch.uniformScale,
    })),
    props: c.props.map((p) => ({
      id: p.id,
      label: p.label,
      asset: ASSET_NAMES[p.assetId] ?? p.assetId,
      at: stage(p.position),
      rotation_deg: round(p.rotation.y),
      scale: p.uniformScale,
      has_image: !!p.imageUrl,
    })),
    empty_objects: c.emptyObjects.map((e) => ({ id: e.id, label: e.label, at: stage(e.position) })),
    groups: c.characterGroups.map((g) => ({ id: g.id, label: g.label, members: g.members.map((m) => m.id) })),
    cameras: c.cameras.map((cam) => ({ id: cam.id, label: cam.label, ...shot(c, cam), look_at: cam.lookAtTarget && cam.lookAtTarget !== '__none__' ? cam.lookAtTarget : null, fov: cam.fov })),
    environment: { has_panorama: !!env.panoramaUrl, has_gaussian_space: env.space?.kind === 'splat', sky_color: env.skyColor },
    timeline: { duration_sec: c.animation.duration, character_track_count: c.animation.characterTracks.length, camera_track_count: c.animation.cameraTracks.length },
    ...(c.aspectRatio ? { aspect_ratio: c.aspectRatio } : {}),
  }
}
