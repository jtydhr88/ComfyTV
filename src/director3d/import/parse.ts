import { t } from '@/director3d/host/i18n'
import {
  DEFAULT_CAMERA_LOOK_AT, DEFAULT_CAMERA_POSITION, DEFAULT_JOINT_ANGLES, MAIN_CAMERA_ID, cloneAngles, newId,
  type BodyType, type Character, type Composition, type Group, type Joint, type JointAngles, type PropAssetId, type Vec3,
} from '@/director3d/model'
import { addCamera, addCharacter, addProp, removeEntities } from '@/director3d/ops'
import { BODIES, PROP_ASSETS, bodyPreset } from '@/director3d/presets'

type BBox = [number, number, number, number]
type Raw = Record<string, any>

export interface SceneImport {
  characters: { body: BodyType; position: Vec3; rotation: Vec3; scale: Vec3; jointAngles: JointAngles; bbox?: BBox }[]
  props: { assetId: PropAssetId; position: Vec3; rotation: Vec3; scale: Vec3 }[]
  cameras: { position: Vec3; lookAt: Vec3; fov: number }[]
  groups: { label: string; members: number[] }[]
}

export type ImportMode = 'insert' | 'replace'

const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d)
const vec = (v: Raw | undefined, d: number): Vec3 => ({ x: num(v?.x, d), y: num(v?.y, d), z: num(v?.z, d) })
const BODY_IDS = new Set<string>(BODIES.map((b) => b.id))
const ASSETS = new Set<string>(PROP_ASSETS)

export function extractJson(text: string): Raw | null {
  const tries = [text.trim(), text.match(/```(?:json)?\s*([\s\S]*?)```/)?.[1]?.trim(), text.match(/\{[\s\S]*\}/)?.[0]]
  for (const s of tries) {
    if (!s) continue
    try { return JSON.parse(s) } catch { continue }
  }
  return null
}

function angles(raw: Raw | undefined): JointAngles {
  const out = cloneAngles(DEFAULT_JOINT_ANGLES)
  for (const joint of Object.keys(out) as Joint[]) {
    const target = out[joint] as Record<string, number>
    for (const k of Object.keys(target)) target[k] = num(raw?.[joint]?.[k], target[k])
  }
  return out
}

function bbox(raw: unknown): BBox | undefined {
  const b = Array.isArray(raw) ? raw : raw && typeof raw === 'object' ? [(raw as Raw).x1, (raw as Raw).y1, (raw as Raw).x2, (raw as Raw).y2] : null
  if (!b || !b.every((v) => typeof v === 'number' && v >= 0 && v <= 1)) return undefined
  return b[0] < b[2] && b[1] < b[3] ? (b as BBox) : undefined
}

export function parseScene(raw: Raw | null): SceneImport | null {
  if (!raw || typeof raw !== 'object') return null
  const list = (v: unknown): Raw[] => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : [])
  const characters = list(raw.characters).map((c) => ({
    body: (BODY_IDS.has(c.bodyType) ? c.bodyType : 'mannequin') as BodyType,
    position: vec(c.position, 0), rotation: vec(c.rotation, 0), scale: vec(c.scale, 1), jointAngles: angles(c.jointAngles), bbox: bbox(c.imageBBox),
  }))
  const props = list(raw.props).filter((p) => ASSETS.has(p.assetId)).map((p) => ({
    assetId: p.assetId as PropAssetId, position: vec(p.position, 0), rotation: vec(p.rotation, 0), scale: vec(p.scale, 1),
  }))
  if (!characters.length && !props.length) return null
  const cameras = list(raw.cameras).map((c) => ({
    position: c.position ? vec(c.position, 0) : { ...DEFAULT_CAMERA_POSITION }, lookAt: c.lookAt ? vec(c.lookAt, 0) : { ...DEFAULT_CAMERA_LOOK_AT },
    fov: Math.min(120, Math.max(10, num(c.fov, 50))),
  }))
  const groups = list(raw.characterGroups).map((g) => ({
    label: typeof g.label === 'string' ? g.label.trim() : '',
    members: [...new Set<number>((Array.isArray(g.members) ? g.members : []).filter((i: unknown) => Number.isInteger(i) && characters[i as number]))],
  })).filter((g) => g.members.length >= 2)
  return { characters, props, cameras, groups }
}

const radius = (c: Character) => Math.min(1.2, Math.max(0.45, Math.max(Math.abs(c.scale.x), Math.abs(c.scale.z)) * Math.abs(c.uniformScale || 1) * 0.5))
const shift = (p: Vec3, dx: number): Vec3 => ({ ...p, x: p.x + dx })

function clearScene(c: Composition, keepCameras: boolean): Composition {
  const ids = [...c.characters, ...c.props, ...c.emptyObjects, ...c.characterGroups, ...(keepCameras ? [] : c.cameras)].map((e) => e.id)
  const next = removeEntities(c, ids)
  return keepCameras ? next : { ...next, cameras: [] }
}

export function applyImport(current: Composition, data: SceneImport, mode: ImportMode): { composition: Composition; ids: string[] } {
  let c = mode === 'replace' ? clearScene(current, !data.cameras.length) : current
  const ids: string[] = []
  const sources: NonNullable<Composition['characterSources']> = []
  data.characters.forEach((ch, i) => {
    const s = bodyPreset(ch.body).scale
    const [next, id] = addCharacter(c, ch.body, ch.position, ch.rotation.y, {
      rotation: ch.rotation, scale: { x: ch.scale.x * s, y: ch.scale.y * s, z: ch.scale.z * s }, jointAngles: ch.jointAngles, pose: 'custom', shadowEnabled: false,
    })
    c = next
    ids.push(id)
    sources.push({ characterId: id, sourceIndex: i, ...(ch.bbox ? { imageBBox: ch.bbox } : {}) })
  })
  const propIds: string[] = []
  for (const p of data.props) {
    const [next, id] = addProp(c, p.assetId, p.position, { rotation: p.rotation, scale: p.scale })
    c = next
    propIds.push(id)
  }
  const cameraIds: string[] = []
  for (const cam of data.cameras) {
    const [next, id] = addCamera(c, { position: cam.position, lookAt: cam.lookAt, fov: cam.fov })
    c = next
    cameraIds.push(id)
  }
  if (!c.cameras.some((cam) => cam.id === MAIN_CAMERA_ID) && c.cameras.length) c = { ...c, cameras: c.cameras.map((cam, i) => (i ? cam : { ...cam, id: MAIN_CAMERA_ID })) }
  const groups: Group[] = data.groups.map((g, i) => ({
    id: newId(), label: g.label || t('d3.groupLabel', c.characterGroups.length + i + 1),
    members: g.members.map((m) => ({ kind: 'character' as const, id: ids[m] })), characterIds: g.members.map((m) => ids[m]),
  }))
  c = { ...c, characterGroups: [...c.characterGroups, ...groups], characterSources: [...(mode === 'insert' ? current.characterSources ?? [] : []), ...sources] }
  if (mode === 'insert') c = avoidOverlap(c, current.characters,new Set([...ids, ...propIds, ...cameraIds]))
  if (mode === 'replace' || data.cameras.length) c = fitCamera(c, sources)
  return { composition: c, ids }
}

const BODY_HEIGHT = 1.75
const NEAREST = 0.6

export function fitCamera(c: Composition, sources: NonNullable<Composition['characterSources']>): Composition {
  const cam = c.cameras.find((x) => x.id === MAIN_CAMERA_ID) ?? c.cameras[0]
  if (!cam) return c
  const f = { x: cam.lookAt.x - cam.position.x, y: cam.lookAt.y - cam.position.y, z: cam.lookAt.z - cam.position.z }
  const len = Math.hypot(f.x, f.y, f.z)
  if (len < 1e-6) return c
  const dir = { x: f.x / len, y: f.y / len, z: f.z / len }
  const half = Math.tan(((cam.fov || 50) * Math.PI) / 360)
  const depths: number[] = []
  const moves: number[] = []
  for (const s of sources) {
    const ch = c.characters.find((x) => x.id === s.characterId)
    if (!ch || !s.imageBBox) continue
    const share = s.imageBBox[3] - s.imageBBox[1]
    const centre = { x: ch.position.x, y: ch.position.y + (BODY_HEIGHT * Math.abs(ch.scale.y || 1)) / 2, z: ch.position.z }
    const depth = (centre.x - cam.position.x) * dir.x + (centre.y - cam.position.y) * dir.y + (centre.z - cam.position.z) * dir.z
    if (!(share > 0.05) || !(depth > 0)) continue
    const wanted = (BODY_HEIGHT * Math.abs(ch.scale.y || 1)) / (2 * half * share)
    depths.push(depth)
    moves.push(depth - wanted)
  }
  if (!moves.length) return c
  const sorted = [...moves].sort((a, b) => a - b)
  const median = sorted[Math.floor(sorted.length / 2)]
  const step = Math.min(median, Math.min(...depths) - NEAREST)
  if (Math.abs(step) < 0.05) return c
  const along = (p: Vec3, k: number): Vec3 => ({ x: p.x + dir.x * k, y: p.y + dir.y * k, z: p.z + dir.z * k })
  const position = along(cam.position, step)
  const lookAt = step > len - 0.3 ? along(cam.lookAt, step) : cam.lookAt
  return { ...c, cameras: c.cameras.map((x) => (x.id === cam.id ? { ...x, position, lookAt } : x)) }
}

function avoidOverlap(c: Composition, existing: Character[], added: Set<string>): Composition {
  const fresh = c.characters.filter((e) => added.has(e.id))
  const hit = fresh.some((a) => existing.some((b) => (a.position.x - b.position.x) ** 2 + (a.position.z - b.position.z) ** 2 < (radius(a) + radius(b)) ** 2))
  if (!hit) return c
  const dx = Math.max(...existing.map((e) => e.position.x + radius(e))) - Math.min(...fresh.map((e) => e.position.x - radius(e))) + 0.8
  if (!(dx > 0)) return c
  return {
    ...c,
    characters: c.characters.map((e) => (added.has(e.id) ? { ...e, position: shift(e.position, dx) } : e)),
    props: c.props.map((e) => (added.has(e.id) ? { ...e, position: shift(e.position, dx) } : e)),
    cameras: c.cameras.map((e) => (added.has(e.id) ? { ...e, position: shift(e.position, dx), lookAt: shift(e.lookAt, dx) } : e)),
  }
}
