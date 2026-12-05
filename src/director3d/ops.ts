import { t } from '@/director3d/host/i18n'
import {
  CHARACTER_COLORS, DEFAULT_JOINT_ANGLES, MAIN_CAMERA_ID, cloneAngles, newCamera, newComposition, newId, vec,
  type BodyType, type Camera, type CameraTrack, type Character, type Composition, type EmptyObject, type EntityRef, type Group, type Prop, type PropAssetId, type Vec3,
} from '@/director3d/model'
import { followAnchor, followOffsetFor, resolvedPosition } from '@/director3d/cameraPose'
import { snapByDefault } from '@/director3d/ground'
import { DEFAULT_PROP_COLOR, bodyPreset } from '@/director3d/presets'
import { sampleComposition } from '@/director3d/timeline'

const characterLabel = (c: Composition) => t('d3.characterLabel', String.fromCharCode(65 + (c.characters.length % 26)))
const propLabel = (c: Composition, assetId: PropAssetId) => t('d3.propNumbered', t(`d3.prop.${assetId}`), c.props.filter((p) => p.assetId === assetId).length + 1)
const cameraLabel = (c: Composition) => t('d3.cameraLabel', c.cameras.length + 1)
const emptyLabel = (c: Composition) => t('d3.emptyLabel', c.emptyObjects.length + 1)
const groupLabel = (c: Composition) => t('d3.groupLabel', c.characterGroups.length + 1)

export const facingYaw = (from: Vec3, to: Vec3) => Math.round((Math.atan2(to.x - from.x, to.z - from.z) * 180) / Math.PI * 10) / 10

export function lookAtRotation(p: Vec3, target: Vec3): Vec3 {
  const [dx, dy, dz] = [target.x - p.x, target.y - p.y, target.z - p.z]
  return { x: (-Math.atan2(dy, Math.hypot(dx, dz)) * 180) / Math.PI, y: (Math.atan2(dx, dz) * 180) / Math.PI, z: 0 }
}

function newCharacter(c: Composition, body: BodyType, at: Vec3 = vec(), yaw = 0, patch: Partial<Character> = {}): Character {
  const preset = bodyPreset(body)
  return {
    id: newId(), label: characterLabel(c), color: CHARACTER_COLORS[c.characters.length % CHARACTER_COLORS.length], bodyType: body,
    pose: 'stand', jointAngles: cloneAngles(DEFAULT_JOINT_ANGLES), position: { ...at }, rotation: vec(0, yaw, 0),
    scale: vec(preset.scale, preset.scale, preset.scale), uniformScale: 1, shadowEnabled: false, visible: true, locked: false,
    panoramaGroundSnapEnabled: snapByDefault(c), ...patch,
  }
}

export const starterComposition = (cameraLabel: string): Composition => addCharacter(newComposition(cameraLabel), 'mannequin')[0]

const STEP = 1
const LIGHT_ROOM = 1.2

export function clearOfLights(c: Composition, at: Vec3): Vec3 {
  const lights = c.props.filter((p) => p.visible !== false && (p.assetId === 'light_point' || p.assetId === 'light_spot'))
  const free = (x: number, z: number) => lights.every((p) => Math.hypot(p.position.x - x, p.position.z - z) >= LIGHT_ROOM * Math.max(1, p.uniformScale ?? 1))
  for (let ring = 0; ring <= 8; ring++) {
    const tries = ring === 0 ? [[0, 0]] : [[ring, 0], [-ring, 0], [0, ring], [0, -ring], [ring, ring], [-ring, ring], [ring, -ring], [-ring, -ring]]
    for (const [dx, dz] of tries) if (free(at.x + dx * STEP, at.z + dz * STEP)) return { x: at.x + dx * STEP, y: at.y, z: at.z + dz * STEP }
  }
  return at
}

export function addCharacter(c: Composition, body: BodyType, at?: Vec3, yaw?: number, patch?: Partial<Character>): [Composition, string] {
  const character = newCharacter(c, body, at, yaw, patch)
  return [{ ...c, characters: [...c.characters, character] }, character.id]
}

function addCharacters(c: Composition, list: Partial<Character>[]): [Composition, string[]] {
  let next = c
  const ids: string[] = []
  for (const patch of list) {
    const [after, id] = addCharacter(next, patch.bodyType ?? 'mannequin', patch.position, patch.rotation?.y, patch)
    next = after
    ids.push(id)
  }
  return [next, ids]
}

export function addProp(c: Composition, assetId: PropAssetId, at: Vec3 = vec(), patch: Partial<Prop> = {}): [Composition, string] {
  const prop: Prop = {
    id: newId(), label: propLabel(c, assetId), assetId, position: { ...at }, rotation: vec(), scale: vec(1, 1, 1), uniformScale: 1,
    color: DEFAULT_PROP_COLOR, visible: true, locked: false, ...patch,
  }
  return [{ ...c, props: [...c.props, prop] }, prop.id]
}

export function addCamera(c: Composition, patch: Partial<Camera> = {}): [Composition, string] {
  const camera = newCamera(cameraLabel(c), patch)
  return [{ ...c, cameras: [...c.cameras, camera] }, camera.id]
}

export function setFollow(c: Composition, id: string, targetId: string, seen = c): Composition {
  const ref: EntityRef = { kind: 'camera', id }
  const cam = c.cameras.find((e) => e.id === id)!
  const at = resolvedPosition(seen, seen.cameras.find((e) => e.id === id) ?? cam)
  if (!targetId) {
    const placed = (k: CameraTrack['keyframes'][number]) => {
      const anchor = k.position && cam.followTargetId && followAnchor(sampleComposition(c, k.time), cam.followTargetId)
      return anchor ? { ...k, position: { x: anchor.x + k.position!.x, y: anchor.y + k.position!.y, z: anchor.z + k.position!.z } } : k
    }
    const cameraTracks = c.animation.cameraTracks.map((tr) => (tr.targetId === id ? { ...tr, keyframes: tr.keyframes.map(placed) } : tr))
    return updateEntity<Camera>({ ...c, animation: { ...c.animation, cameraTracks } }, ref, { position: at, followTargetId: undefined, followViewMode: undefined, followOffset: undefined })
  }
  const anchor = followAnchor(seen, targetId)
  if (!anchor) return c
  const mode = cam.followViewMode ?? 'thirdPerson'
  const followOffset = followOffsetFor({ ...cam, position: at }, mode, anchor, seen.characters.some((e) => e.id === targetId))
  const next = updateEntity<Camera>(c, ref, { followTargetId: targetId, followViewMode: mode, followOffset })
  const tracks = next.animation.cameraTracks.filter((tr) => tr.targetId === id)
  const paths = new Set(tracks.map((tr) => tr.motionPathId))
  const cameraTracks = next.animation.cameraTracks.map((tr) => tr.targetId !== id ? tr : {
    ...tr,
    keyframes: tr.keyframes.map(({ position: _, ...k }) => k).filter((k) => Object.keys(k).length > 1),
    speedCurveSegments: tr.speedCurveSegments?.filter((s) => s.propertyKey !== 'position'),
    motionPathId: undefined, motionPathStart: undefined, motionPathEnd: undefined, motionPathOffset: undefined, motionPath: undefined,
  })
  return { ...next, animation: { ...next.animation, cameraTracks, motionPaths: next.animation.motionPaths.filter((p) => !paths.has(p.id)) } }
}

export function addEmptyObject(c: Composition, at: Vec3 = vec()): [Composition, string] {
  const empty: EmptyObject = { id: newId(), label: emptyLabel(c), position: { ...at }, visible: true, locked: false }
  return [{ ...c, emptyObjects: [...c.emptyObjects, empty] }, empty.id]
}

const LISTS = { character: 'characters', prop: 'props', camera: 'cameras', emptyObject: 'emptyObjects', group: 'characterGroups' } as const

export function duplicateEntity(c: Composition, ref: EntityRef, at?: Vec3): [Composition, string] | null {
  if (ref.kind === 'emptyObject' || ref.kind === 'group') return null
  const key = LISTS[ref.kind]
  const source = (c[key] as (Character | Prop | Camera)[]).find((e) => e.id === ref.id)
  if (!source) return null
  const p = source.position
  const position = at ? { x: at.x, y: ref.kind === 'camera' ? p.y : at.y, z: at.z } : { ...p, x: p.x + (ref.kind === 'character' ? 0.8 : 0.5) }
  const copy = { ...structuredClone(source), id: newId(), label: t('d3.copyLabel', source.label), position }
  if ('screenshots' in copy) {
    copy.screenshots = copy.screenshots.map((s) => ({ ...s, id: `shot-${newId()}` }))
    const anchor = copy.followTargetId && followAnchor(c, copy.followTargetId)
    if (anchor) copy.followOffset = { x: position.x - anchor.x, y: position.y - anchor.y, z: position.z - anchor.z }
  }
  return [{ ...c, [key]: [...c[key], copy] }, copy.id]
}

export function updateEntity<T extends object>(c: Composition, ref: EntityRef, patch: Partial<T>): Composition {
  const key = LISTS[ref.kind]
  return { ...c, [key]: (c[key] as { id: string }[]).map((e) => (e.id === ref.id ? { ...e, ...patch } : e)) }
}

function untarget(c: Composition, cam: Camera, gone: Set<string>): Camera {
  const unfollowed = cam.followTargetId && gone.has(cam.followTargetId)
    ? { position: resolvedPosition(c, cam), followTargetId: undefined, followViewMode: undefined, followOffset: undefined }
    : {}
  return { ...cam, ...unfollowed, lookAtTarget: gone.has(cam.lookAtTarget) ? '' : cam.lookAtTarget }
}

export function removeEntities(c: Composition, ids: string[]): Composition {
  const members = c.characterGroups.filter((g) => ids.includes(g.id)).flatMap((g) => g.members.map((m) => m.id))
  const gone = new Set([...ids, ...members].filter((id) => id !== MAIN_CAMERA_ID || c.cameras[0]?.id !== id))
  const groups = c.characterGroups
    .filter((g) => !gone.has(g.id))
    .map((g) => ({ ...g, members: g.members.filter((m) => !gone.has(m.id)), characterIds: g.characterIds.filter((id) => !gone.has(id)) }))
    .filter((g) => g.members.length >= 2)
  for (const g of c.characterGroups) if (!groups.some((k) => k.id === g.id)) gone.add(g.id)
  const keep = <T extends { id: string }>(list: T[]) => list.filter((e) => !gone.has(e.id))
  const anim = c.animation
  const live = <T extends { targetId: string }>(tracks: T[]) => tracks.filter((tr) => !gone.has(tr.targetId))
  const orphans = new Set([...anim.characterTracks, ...anim.propTracks, ...anim.cameraTracks, ...anim.groupTracks].filter((tr) => gone.has(tr.targetId)).map((tr) => tr.motionPathId))
  return {
    ...c,
    characters: keep(c.characters),
    props: keep(c.props),
    emptyObjects: keep(c.emptyObjects),
    characterGroups: groups,
    cameras: keep(c.cameras).map((cam) => untarget(c, cam, gone)),
    animation: {
      ...anim,
      characterTracks: live(anim.characterTracks),
      propTracks: live(anim.propTracks),
      cameraTracks: live(anim.cameraTracks),
      groupTracks: live(anim.groupTracks),
      motionPaths: anim.motionPaths.filter((p) => !orphans.has(p.id)),
    },
  }
}

export function groupEntities(c: Composition, refs: EntityRef[]): [Composition, string] | null {
  const members = refs.filter((r) => r.kind !== 'group' && !c.characterGroups.some((g) => g.members.some((m) => m.id === r.id))) as Group['members']
  if (members.length < 2) return null
  const characterIds = members.filter((m) => m.kind === 'character').map((m) => m.id)
  const group: Group = { id: newId(), label: groupLabel(c), members, characterIds }
  return [{ ...c, characterGroups: [...c.characterGroups, group] }, group.id]
}

export function ungroup(c: Composition, ids: string[]): Composition {
  const gone = new Set(ids)
  return {
    ...c,
    characterGroups: c.characterGroups.filter((g) => !gone.has(g.id)),
    cameras: c.cameras.map((cam) => untarget(c, cam, gone)),
    animation: { ...c.animation, groupTracks: c.animation.groupTracks.filter((tr) => !gone.has(tr.targetId)) },
  }
}

export function addCrowd(c: Composition, rows: number, cols: number, spacing: number, yawAt: (p: Vec3) => number, place = (p: Vec3) => p): [Composition, string] {
  const spots = Array.from({ length: rows * cols }, (_, i) => place({ x: ((i % cols) - (cols - 1) / 2) * spacing, y: 0, z: (Math.floor(i / cols) - (rows - 1) / 2) * spacing }))
  const [next, ids] = addCharacters(c, spots.map((position) => ({ position, rotation: vec(0, yawAt(position), 0) })))
  if (ids.length < 2) return [next, ids[0]]
  const label = rows > 1 ? t('d3.crowdGroup', rows, cols) : t('d3.crowdLine', ids.length)
  const group: Group = { id: newId(), label, members: ids.map((id) => ({ kind: 'character', id })), characterIds: ids }
  return [{ ...next, characterGroups: [...next.characterGroups, group] }, group.id]
}
