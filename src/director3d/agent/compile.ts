import {
  CHARACTER_COLORS, MAIN_CAMERA_ID, newId,
  type Character, type Composition, type EntityKind, type EntityRef, type Group, type PoseId, type Prop, type PropAssetId,
} from '@/director3d/model'
import { removeEntities } from '@/director3d/ops'
import { timelineTimes } from '@/director3d/timeline'
import { animateCamera, animateCharacter } from '@/director3d/agent/animate'
import { overlaps } from '@/director3d/agent/overlaps'
import { SEATS, seatPlace } from '@/director3d/seating'
import { bodyPatch, facingRotation, mainCameraPos, placeCamera, poseAngles, r3, stageToWorld, type Scope } from '@/director3d/agent/placement'
import { DirectorError, type Args, type Command } from '@/director3d/agent/validate'

export interface Media { mediaType: 'image' | 'video'; url: string }

export type OutputPlan =
  | { op: 'capture'; commandIndex: number; cameraId: string; views: string; aspectRatio: string }
  | { op: 'record'; commandIndex: number; aspectRatio: string; resolution: string; continueFrom?: string }

export interface Compiled { composition: Composition; refIds: Record<string, string>; outputPlans: OutputPlan[]; hasSceneMutations: boolean; warnings: string[] }

const ASSET_IDS: Record<string, PropAssetId> = {
  cube: 'mesh_cube', sphere: 'mesh_sphere', cylinder: 'mesh_cylinder', tree: 'tree_large', street_lamp: 'streetlamp', trash_can: 'trash_bin', arrow_marker: 'arrow',
}
const KIND_FIELDS: Record<EntityKind, string[]> = {
  character: ['body', 'from_ref', 'at', 'facing', 'pose', 'sit_on', 'scale', 'color'],
  prop: ['asset', 'at', 'scale', 'rotation_deg', 'color', 'image_ref'],
  camera: ['shot_size', 'angle', 'side', 'azimuth_deg', 'look_at', 'fov'],
  emptyObject: ['at'],
  group: ['members'],
}
const MEMBER_KINDS = new Set<EntityKind>(['character', 'prop', 'emptyObject'])

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v))

class Compiler implements Scope {
  c: Composition
  temps = new Map<string, { kind: EntityKind; id: string; removed: boolean }>()
  removed = new Set<string>()
  outputPlans: OutputPlan[] = []
  timed: { time: number; index: number }[] = []
  mutated = false
  touched = new Set<string>()
  durationIndex: number | undefined

  constructor(c: Composition, readonly media: Record<string, Media>) {
    this.c = clone(c)
  }

  find(id: string): EntityRef | undefined {
    const c = this.c
    if (c.characters.some((e) => e.id === id)) return { kind: 'character', id }
    if (c.props.some((e) => e.id === id)) return { kind: 'prop', id }
    if (c.cameras.some((e) => e.id === id)) return { kind: 'camera', id }
    if (c.emptyObjects.some((e) => e.id === id)) return { kind: 'emptyObject', id }
    if (c.characterGroups.some((e) => e.id === id)) return { kind: 'group', id }
  }

  byLabel(label: string): EntityRef[] {
    const c = this.c
    const lists: [EntityKind, { id: string; label: string }[]][] = [
      ['character', c.characters],
      ['prop', c.props],
      ['camera', c.cameras],
      ['emptyObject', c.emptyObjects],
      ['group', c.characterGroups],
    ]
    return lists.flatMap(([kind, list]) => list.filter((e) => e.label === label && !this.removed.has(e.id)).map((e) => ({ kind, id: e.id })))
  }

  resolve(ref: string, i: number, kinds?: EntityKind | Set<EntityKind>): EntityRef {
    const temp = this.temps.get(ref)
    if (temp?.removed || this.removed.has(temp?.id ?? ref)) throw new DirectorError('removed_ref', `Reference "${ref}" was removed earlier in this batch.`, i)
    let hit: EntityRef | undefined = temp ?? this.find(ref)
    if (!hit) {
      const matches = this.byLabel(ref)
      if (matches.length > 1) {
        throw new DirectorError(
          'unknown_ref',
          `Reference "${ref}" matches ${matches.length} entities by label — use the entity id instead (see ref_ids or a read command's scene_summary).`,
          i,
        )
      }
      hit = matches[0]
    }
    if (!hit) {
      const candidates = [/\(\s*id\s*:\s*([A-Za-z0-9_-]{1,64})\s*\)\s*$/.exec(ref)?.[1], ref.replace(/\s*\([^()]*\)\s*$/, '').replace(/^@/, '').trim()].filter((s): s is string => !!s && s !== ref)
      for (const key of candidates) {
        const found = this.find(key) ?? this.byLabel(key)[0]
        if (found && !this.removed.has(found.id)) {
          hit = found
          break
        }
      }
    }
    if (!hit) throw new DirectorError('unknown_ref', `Reference "${ref}" does not exist in the current scene.`, i)
    const allowed = !kinds || (typeof kinds === 'string' ? kinds === hit.kind : kinds.has(hit.kind))
    if (!allowed) throw new DirectorError('wrong_ref_type', `Reference "${ref}" points to ${hit.kind}, which is invalid for this command.`, i)
    return { kind: hit.kind, id: hit.id }
  }

  claim(ref: string, kind: EntityKind, i: number): string {
    if (this.temps.has(ref) || this.find(ref) || this.removed.has(ref)) throw new DirectorError('duplicate_ref', `Temporary ref "${ref}" is ambiguous or duplicated.`, i)
    const id = newId()
    this.temps.set(ref, { kind, id, removed: false })
    return id
  }

  external(node: string, type: Media['mediaType'], i: number): Media {
    const m = this.media[node]
    if (!m) throw new DirectorError('external_ref_not_found', `Canvas node "${node}" was not resolved.`, i)
    if (m.mediaType !== type) throw new DirectorError('external_ref_wrong_type', `Canvas node "${node}" must be ${type}, not ${m.mediaType}.`, i)
    return m
  }

  groupMembers(refs: string[], i: number): Group['members'] {
    const list = refs.map((r) => this.resolve(r, i, MEMBER_KINDS))
    if (new Set(list.map((m) => m.id)).size !== list.length) throw new DirectorError('invalid_command', 'Group members must resolve to distinct entities.', i)
    const grouped = new Set(this.c.characterGroups.flatMap((g) => g.members.map((m) => m.id)))
    const taken = list.find((m) => grouped.has(m.id))
    if (taken) throw new DirectorError('invalid_command', `Entity "${taken.id}" already belongs to a group.`, i)
    return list as Group['members']
  }

  run(cmd: Command, i: number) {
    if (cmd.op === 'read') return
    if (cmd.op === 'capture') return void this.outputPlans.push({ op: 'capture', commandIndex: i, cameraId: this.captureCamera(cmd, i), views: cmd.views!, aspectRatio: cmd.aspect_ratio! })
    if (cmd.op === 'record') {
      if (cmd.continue_from) this.external(cmd.continue_from, 'video', i)
      return void this.outputPlans.push({ op: 'record', commandIndex: i, aspectRatio: cmd.aspect_ratio!, resolution: cmd.resolution!, continueFrom: cmd.continue_from })
    }
    this.mutated = true
    const c = this.c
    switch (cmd.op) {
      case 'add_character': {
        const body = cmd.body ?? 'mannequin'
        const seat = cmd.sit_on ? this.seat(cmd.sit_on, i) : undefined
        const position = seat?.position ?? stageToWorld(cmd.at!)
        const wolf = body === 'wolf'
        const pose = (cmd.pose ?? (seat ? 'sit' : 'stand')) as PoseId
        const character: Character = {
          id: this.claim(cmd.ref!, 'character', i), label: cmd.ref!, color: cmd.color ?? (wolf ? '#6F7680' : CHARACTER_COLORS[c.characters.length % CHARACTER_COLORS.length]),
          bodyType: 'mannequin', pose, jointAngles: poseAngles(pose), position, rotation: seat?.rotation ?? facingRotation(position, cmd.facing ?? 'camera', mainCameraPos(this.c)),
          scale: { x: 1, y: 1, z: 1 }, uniformScale: cmd.scale ?? 1, shadowEnabled: false, visible: true, locked: false, panoramaGroundSnapEnabled: false, useMannequin: false,
          ...bodyPatch(body),
        }
        c.characters.push(character)
        this.touched.add(character.id)
        break
      }
      case 'add_prop': {
        const prop: Prop = {
          id: this.claim(cmd.ref!, 'prop', i), label: cmd.ref!, assetId: ASSET_IDS[cmd.asset!] ?? (cmd.asset as PropAssetId), position: stageToWorld(cmd.at!),
          rotation: { x: 0, y: r3(cmd.rotation_deg ?? 0), z: 0 }, scale: { x: 1, y: 1, z: 1 }, uniformScale: cmd.scale ?? 1, color: cmd.color ?? '#d7e7ff', visible: true, locked: false,
          ...(cmd.image_ref ? { imageUrl: this.external(cmd.image_ref, 'image', i).url } : {}),
        }
        c.props.push(prop)
        this.touched.add(prop.id)
        break
      }
      case 'add_camera': {
        const id = this.claim(cmd.ref!, 'camera', i)
        c.cameras.push({ ...placeCamera(this, cmd, i), id, label: cmd.ref! })
        break
      }
      case 'add_empty_object':
        c.emptyObjects.push({ id: this.claim(cmd.ref!, 'emptyObject', i), label: cmd.ref!, position: stageToWorld(cmd.at!), visible: true, locked: false })
        break
      case 'add_group': {
        const members = this.groupMembers(cmd.members!, i)
        c.characterGroups.push({ id: this.claim(cmd.ref!, 'group', i), label: cmd.ref!, members, characterIds: members.filter((m) => m.kind === 'character').map((m) => m.id) })
        break
      }
      case 'update': return this.update(cmd, i)
      case 'remove': return this.remove(cmd, i)
      case 'set_environment':
        c.environment = { ...c.environment, ...(cmd.sky_color ? { skyColor: cmd.sky_color } : {}), ...(cmd.panorama_ref ? { panoramaUrl: this.external(cmd.panorama_ref, 'image', i).url } : {}) }
        break
      case 'set_duration':
        c.animation.duration = cmd.seconds!
        this.durationIndex = i
        break
      case 'animate_character': return animateCharacter(this, cmd, i)
      case 'animate_camera': return animateCamera(this, cmd, i)
    }
  }

  seat(ref: string, i: number) {
    const prop = this.c.props.find((p) => p.id === this.resolve(ref, i, 'prop').id)!
    if (!SEATS[prop.assetId]) throw new DirectorError('invalid_command', `sit_on needs a chair, sofa or bench, not ${prop.assetId}.`, i)
    return seatPlace(prop)
  }

  captureCamera(cmd: Command, i: number): string {
    if (cmd.ref) return this.resolve(cmd.ref, i, 'camera').id
    const tl = this.c.animation
    const active = tl.cameraTracks.find((tr) => tr.id === tl.activeCameraTrackId)
    if (active?.targetId && this.c.cameras.some((cam) => cam.id === active.targetId)) return active.targetId
    const first = this.c.cameras[0]
    if (!first) throw new DirectorError('invalid_command', 'capture requires an available Director camera.', i)
    return first.id
  }

  update(cmd: Command, i: number) {
    const hit = this.resolve(cmd.ref!, i)
    const field = Object.entries(cmd).filter(([k, v]) => k !== 'op' && k !== 'ref' && v !== undefined).map(([k]) => k).find((k) => !KIND_FIELDS[hit.kind].includes(k))
    if (field) throw new DirectorError('wrong_ref_type', `${field} cannot update a ${hit.kind}.`, i)
    const c = this.c
    if (cmd.at && (hit.kind === 'character' || hit.kind === 'prop')) this.touched.add(hit.id)
    if (hit.kind === 'character') {
      const k = c.characters.findIndex((e) => e.id === hit.id)
      let ch = c.characters[k]
      if (cmd.body) ch = { ...ch, ...bodyPatch(cmd.body) }
      const seat = cmd.sit_on ? this.seat(cmd.sit_on, i) : undefined
      const position = seat?.position ?? (cmd.at ? stageToWorld(cmd.at) : ch.position)
      const pose = cmd.pose ?? (seat ? 'sit' : undefined)
      c.characters[k] = {
        ...ch, position, rotation: seat?.rotation ?? (cmd.facing ? facingRotation(position, cmd.facing, mainCameraPos(this.c)) : ch.rotation),
        pose: (pose as PoseId) ?? ch.pose, jointAngles: pose ? poseAngles(pose) : ch.jointAngles, uniformScale: cmd.scale ?? ch.uniformScale, color: cmd.color ?? ch.color,
      }
    } else if (hit.kind === 'prop') {
      const k = c.props.findIndex((e) => e.id === hit.id)
      const p = c.props[k]
      const asset = cmd.asset ? ASSET_IDS[cmd.asset] ?? (cmd.asset as PropAssetId) : p.assetId
      if (cmd.image_ref && asset !== 'image_board') throw new DirectorError('invalid_command', 'image_ref is only valid when the prop is image_board.', i)
      const imageUrl = cmd.image_ref ? this.external(cmd.image_ref, 'image', i).url : asset === 'image_board' ? p.imageUrl : undefined
      if (asset === 'image_board' && !imageUrl) throw new DirectorError('invalid_command', 'Changing a prop to image_board requires image_ref.', i)
      c.props[k] = {
        ...p, assetId: asset, position: cmd.at ? stageToWorld(cmd.at) : p.position, rotation: cmd.rotation_deg !== undefined ? { ...p.rotation, y: r3(cmd.rotation_deg) } : p.rotation,
        uniformScale: cmd.scale ?? p.uniformScale, color: cmd.color ?? p.color, imageUrl,
      }
    } else if (hit.kind === 'camera') {
      const k = c.cameras.findIndex((e) => e.id === hit.id)
      c.cameras[k] = placeCamera(this, cmd, i, c.cameras[k])
    } else if (hit.kind === 'emptyObject') {
      const k = c.emptyObjects.findIndex((e) => e.id === hit.id)
      c.emptyObjects[k] = { ...c.emptyObjects[k], position: stageToWorld(cmd.at!) }
    } else {
      const k = c.characterGroups.findIndex((g) => g.id === hit.id)
      const group = c.characterGroups[k]
      const before = c.characterGroups
      c.characterGroups = before.filter((g) => g.id !== hit.id)
      try {
        const members = this.groupMembers(cmd.members!, i)
        c.characterGroups = [...c.characterGroups, { ...group, members, characterIds: members.filter((m) => m.kind === 'character').map((m) => m.id) }]
      } catch (e) {
        c.characterGroups = before
        throw e
      }
    }
  }

  remove(cmd: Command, i: number) {
    const hit = this.resolve(cmd.ref!, i)
    if (hit.kind === 'camera' && (hit.id === MAIN_CAMERA_ID || this.c.cameras[0]?.id === hit.id)) throw new DirectorError('protected_entity', 'The Director main camera cannot be removed.', i)
    const groups = new Set(this.c.characterGroups.map((g) => g.id))
    this.c = removeEntities(this.c, [hit.id])
    this.removed.add(hit.id)
    for (const id of groups) if (!this.c.characterGroups.some((g) => g.id === id)) this.removed.add(id)
    const temp = this.temps.get(cmd.ref!)
    if (temp) temp.removed = true
    this.c.animation = { ...this.c.animation, groupTracks: this.c.animation.groupTracks.filter((tr) => !this.removed.has(tr.targetId)) }
  }

  finish(): Compiled {
    const tl = this.c.animation
    const late = this.timed.find((v) => v.time > tl.duration + 1e-3)
    if (late) throw new DirectorError('keyframe_out_of_range', `A keyframe at ${late.time}s exceeds the final ${tl.duration}s duration.`, late.index)
    const bad = timelineTimes(tl).find((t) => t > tl.duration + 1e-3 || t < 0)
    if (bad !== undefined) throw new DirectorError('keyframe_out_of_range', `Existing timeline data at ${bad}s does not fit the final ${tl.duration}s duration.`, this.durationIndex ?? 0)
    return {
      composition: this.c,
      refIds: Object.fromEntries([...this.temps].map(([ref, v]) => [ref, v.id])),
      outputPlans: this.outputPlans,
      hasSceneMutations: this.mutated,
      warnings: overlaps(this.c, this.touched),
    }
  }
}

export function compile(args: Args, composition: Composition, media: Record<string, Media>): Compiled {
  const compiler = new Compiler(composition, media)
  args.commands.forEach((cmd, i) => {
    if (cmd.from_ref) throw new DirectorError('unsupported', `SAM character reconstruction is unavailable for "${cmd.from_ref}".`, i)
    compiler.run(cmd, i)
  })
  return compiler.finish()
}
