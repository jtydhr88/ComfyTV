export class DirectorError extends Error {
  constructor(readonly code: string, message: string, readonly commandIndex?: number) {
    super(message)
  }
}

export interface At { x: number; z: number }
export interface CharacterKey { at_sec: number; at?: At; facing?: string; pose?: string }
export interface CameraKeyCmd { at_sec: number; shot_size?: string; angle?: string; look_at?: string; fov?: number }
interface Move { from_sec: number; to_sec: number; preset: string; follow?: string }

export interface Command {
  op: string
  ref?: string
  body?: string
  from_ref?: string
  asset?: string
  at?: At
  facing?: string
  pose?: string
  sit_on?: string
  scale?: number
  rotation_deg?: number
  color?: string
  image_ref?: string
  members?: string[]
  shot_size?: string
  angle?: string
  side?: string
  azimuth_deg?: number
  look_at?: string
  fov?: number
  panorama_ref?: string
  sky_color?: string
  seconds?: number
  keyframes?: (CharacterKey | CameraKeyCmd)[]
  walk_cycle?: boolean
  path?: string
  moves?: Move[]
  views?: string
  aspect_ratio?: string
  resolution?: string
  continue_from?: string
}

export interface Args { commands: Command[]; base_revision?: string; target_node?: string }

const set = (...v: string[]) => new Set(v)

const OPS = set(
  'add_character',
  'add_prop',
  'add_camera',
  'add_empty_object',
  'add_group',
  'update',
  'remove',
  'set_environment',
  'set_duration',
  'animate_character',
  'animate_camera',
  'capture',
  'record',
  'read',
)
const BODIES = set('mannequin', 'female', 'muscular', 'slim', 'teen', 'child', 'broad', 'chibi', 'wolf')
const FACINGS = set('camera', 'away', 'left', 'right')
const POSE_NAMES = set(
  'stand', 'tpose', 'walk', 'run', 'sit', 'crouch', 'one_knee', 'two_knees', 'hands_hips', 'lean',
  'bow', 'think', 'fight', 'kick', 'throw', 'push', 'wave', 'stretch', 'arms_crossed', 'phone',
)
const ASSETS = set(
  'cube', 'sphere', 'cylinder', 'chair', 'sofa', 'square_table', 'round_table', 'wall_2m', 'wall_3m', 'column', 'staircase',
  'tree', 'rock', 'bush', 'car', 'bicycle', 'street_lamp', 'bench', 'trash_can', 'arrow_marker', 'area_marker', 'image_board',
)
const SHOTS = set('closeup', 'close', 'medium', 'full', 'long')
const ANGLES = set('level', 'bird_eye', 'worm_eye', 'over_shoulder')
const SIDES = set('front', 'left', 'right', 'back')
const PATHS = set('line', 'ring', 'rectangle')
const MOVES = set('orbit', 'half_arc', 'push_in', 'pull_out', 'pedestal_up', 'truck_right', 'spiral_up')
const VIEWS = set('current', '4', '12')
const ASPECTS = set('1:1', '3:4', '4:3', '9:16', '16:9', '21:9')
const RESOLUTIONS = set('720p', '1080p')
const FIELDS = set(
  'op', 'ref', 'body', 'from_ref', 'asset', 'at', 'facing', 'pose', 'sit_on', 'scale', 'rotation_deg', 'color', 'image_ref', 'members',
  'shot_size', 'angle', 'side', 'azimuth_deg', 'look_at', 'fov', 'panorama_ref', 'sky_color', 'seconds', 'keyframes', 'walk_cycle', 'path',
  'moves', 'views', 'aspect_ratio', 'resolution', 'continue_from',
)
const UPDATE = ['body', 'from_ref', 'asset', 'at', 'facing', 'pose', 'sit_on', 'scale', 'rotation_deg', 'color', 'image_ref', 'members', 'shot_size', 'angle', 'side', 'azimuth_deg', 'look_at', 'fov']
const OP_FIELDS: Record<string, Set<string>> = {
  add_character: set('op', 'ref', 'body', 'from_ref', 'at', 'facing', 'pose', 'sit_on', 'scale', 'color'),
  add_prop: set('op', 'ref', 'asset', 'at', 'rotation_deg', 'scale', 'color', 'image_ref'),
  add_camera: set('op', 'ref', 'shot_size', 'angle', 'side', 'azimuth_deg', 'look_at', 'fov'),
  add_empty_object: set('op', 'ref', 'at'),
  add_group: set('op', 'ref', 'members'),
  update: set('op', 'ref', ...UPDATE),
  remove: set('op', 'ref'),
  set_environment: set('op', 'panorama_ref', 'sky_color'),
  set_duration: set('op', 'seconds'),
  animate_character: set('op', 'ref', 'keyframes', 'walk_cycle', 'path'),
  animate_camera: set('op', 'ref', 'keyframes', 'moves'),
  capture: set('op', 'ref', 'views', 'aspect_ratio'),
  record: set('op', 'aspect_ratio', 'resolution', 'continue_from'),
  read: set('op'),
}

type Raw = Record<string, unknown>

const isObject = (v: unknown): v is Raw => !!v && typeof v === 'object' && !Array.isArray(v)
const present = (v: unknown) => v !== undefined && v !== null

function fail(i: number, message: string): never {
  throw new DirectorError('invalid_command', message, i)
}

function str(v: unknown, name: string, i: number, ref = false): string {
  if (typeof v !== 'string' || !v.trim()) fail(i, `${name} must be a non-empty string.`)
  const s = v.trim()
  if (s.length > 256) fail(i, `${name} is too long.`)
  if (ref && !/^[\p{L}][\p{L}\p{N}_-]{0,63}$/u.test(s)) fail(i, `${name} must be a short name (letters/digits/_/-, no spaces or punctuation); Chinese is allowed.`)
  return s
}

const optStr = (v: unknown, name: string, i: number) => (present(v) ? str(v, name, i) : undefined)

function num(v: unknown, name: string, i: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) fail(i, `${name} must be finite.`)
  return v
}

const optNum = (v: unknown, name: string, i: number) => (present(v) ? num(v, name, i) : undefined)

function pick(v: unknown, name: string, allowed: Set<string>, i: number, required = false): string | undefined {
  if (!present(v)) {
    if (required) fail(i, `${name} is required.`)
    return undefined
  }
  if (typeof v !== 'string' || !allowed.has(v)) fail(i, `${name} is unsupported.`)
  return v
}

function at(v: unknown, name: string, i: number, required = false): At | undefined {
  if (!present(v)) {
    if (required) fail(i, `${name} is required.`)
    return undefined
  }
  if (!isObject(v)) fail(i, `${name} must be an object.`)
  const extra = Object.keys(v).find((k) => k !== 'x' && k !== 'z')
  if (extra) fail(i, `${name}.${extra} is not supported.`)
  const x = num(v.x, `${name}.x`, i)
  const z = num(v.z, `${name}.z`, i)
  if (x < -1 || x > 1 || z < 0 || z > 1) fail(i, `${name} must stay within x [-1, 1] and z [0, 1].`)
  return { x, z }
}

function color(v: unknown, name: string, i: number) {
  if (!present(v)) return undefined
  const s = str(v, name, i)
  if (!/^#[0-9a-f]{6}$/i.test(s)) fail(i, `${name} must be a six-digit hex color.`)
  return s
}

function scale(v: unknown, i: number) {
  const s = optNum(v, 'scale', i)
  if (s !== undefined && (s <= 0 || s > 10)) fail(i, 'scale must be within (0, 10].')
  return s
}

function fov(v: unknown, i: number) {
  const f = optNum(v, 'fov', i)
  if (f !== undefined && (f < 20 || f > 90)) fail(i, 'fov must be within [20, 90].')
  return f
}

function keyframes(v: unknown, i: number, kind: 'character' | 'camera') {
  if (!Array.isArray(v) || !v.length) fail(i, 'keyframes must be a non-empty array.')
  if (v.length > 50) fail(i, 'keyframes cannot exceed 50 items.')
  const allowed = kind === 'character' ? set('at_sec', 'at', 'facing', 'pose') : set('at_sec', 'shot_size', 'angle', 'look_at', 'fov')
  return v.map((k, j) => {
    if (!isObject(k)) fail(i, `keyframes[${j}] must be an object.`)
    const extra = Object.keys(k).find((f) => !allowed.has(f) && present(k[f]))
    if (extra) fail(i, `keyframes[${j}].${extra} is not valid for ${kind}.`)
    const time = num(k.at_sec, `keyframes[${j}].at_sec`, i)
    if (time < 0 || time > 15) fail(i, 'keyframe at_sec must be within [0, 15].')
    if (kind === 'character') {
      const key = { at_sec: time, at: at(k.at, `keyframes[${j}].at`, i), facing: pick(k.facing, 'facing', FACINGS, i), pose: pick(k.pose, 'pose', POSE_NAMES, i) }
      if (!key.at && !key.facing && !key.pose) fail(i, 'Each character keyframe needs at, facing, or pose.')
      return key
    }
    const key = { at_sec: time, shot_size: pick(k.shot_size, 'shot_size', SHOTS, i), angle: pick(k.angle, 'angle', ANGLES, i), look_at: optStr(k.look_at, 'look_at', i), fov: fov(k.fov, i) }
    if (!key.shot_size && !key.angle && !key.look_at && key.fov === undefined) fail(i, 'Each camera keyframe needs shot_size, angle, look_at, or fov.')
    return key
  })
}

function members(v: unknown, i: number) {
  if (!Array.isArray(v) || v.length < 2) fail(i, 'members must contain at least two refs.')
  if (v.length > 50) fail(i, 'members cannot exceed 50 items.')
  const refs = v.map((m, j) => str(m, `members[${j}]`, i))
  if (new Set(refs).size !== refs.length) fail(i, 'members must be unique.')
  return refs
}

function moves(v: unknown, i: number): Move[] {
  if (!Array.isArray(v) || !v.length) fail(i, 'moves must be a non-empty array.')
  if (v.length > 50) fail(i, 'moves cannot exceed 50 items.')
  return v.map((m, j) => {
    if (!isObject(m)) fail(i, `moves[${j}] must be an object.`)
    const extra = Object.keys(m).find((f) => !['from_sec', 'to_sec', 'preset', 'follow'].includes(f) && present(m[f]))
    if (extra) fail(i, `moves[${j}].${extra} is not supported.`)
    const from = num(m.from_sec, `moves[${j}].from_sec`, i)
    const to = num(m.to_sec, `moves[${j}].to_sec`, i)
    if (from < 0 || to > 15 || to <= from) fail(i, 'Each camera move requires 0 <= from_sec < to_sec <= 15.')
    return { from_sec: from, to_sec: to, preset: pick(m.preset, 'preset', MOVES, i, true)!, follow: optStr(m.follow, 'follow', i) }
  })
}

function command(raw: unknown, i: number): Command {
  if (!isObject(raw)) fail(i, 'Each command must be an object.')
  const op = pick(raw.op, 'op', OPS, i, true)!
  const unknown = Object.keys(raw).find((k) => !FIELDS.has(k))
  if (unknown) fail(i, `${unknown} is not a director_apply field.`)
  const invalid = Object.keys(raw).find((k) => present(raw[k]) && !OP_FIELDS[op].has(k))
  if (invalid) fail(i, `${invalid} is not valid for ${op}.`)
  const c: Command = { op }
  if (op.startsWith('add_')) c.ref = str(raw.ref, 'ref', i, true)
  else if (['update', 'remove', 'animate_character', 'animate_camera'].includes(op)) c.ref = str(raw.ref, 'ref', i)
  else if (op === 'capture') c.ref = optStr(raw.ref, 'ref', i)
  const placement = (required: boolean) => {
    c.at = at(raw.at, 'at', i, required)
    c.scale = scale(raw.scale, i)
    c.color = color(raw.color, 'color', i)
  }
  const character = () => {
    c.body = pick(raw.body, 'body', BODIES, i)
    c.from_ref = optStr(raw.from_ref, 'from_ref', i)
    c.facing = pick(raw.facing, 'facing', FACINGS, i)
    c.pose = pick(raw.pose, 'pose', POSE_NAMES, i)
    c.sit_on = optStr(raw.sit_on, 'sit_on', i)
    if (c.sit_on && (present(raw.at) || present(raw.facing))) fail(i, 'sit_on places and turns the character itself: leave out at and facing.')
    if (c.body === 'wolf' && c.from_ref) fail(i, 'from_ref cannot be combined with body=wolf.')
  }
  const camera = () => {
    c.shot_size = pick(raw.shot_size, 'shot_size', SHOTS, i)
    c.angle = pick(raw.angle, 'angle', ANGLES, i)
    c.side = pick(raw.side, 'side', SIDES, i)
    c.azimuth_deg = optNum(raw.azimuth_deg, 'azimuth_deg', i)
    if (c.azimuth_deg !== undefined && (c.azimuth_deg < -180 || c.azimuth_deg > 180)) fail(i, 'azimuth_deg must be within [-180, 180].')
    if (c.side && c.azimuth_deg !== undefined) fail(i, 'Use side or azimuth_deg, not both.')
    c.look_at = optStr(raw.look_at, 'look_at', i)
    c.fov = fov(raw.fov, i)
  }
  switch (op) {
    case 'add_character':
      character()
      c.body ??= 'mannequin'
      placement(!c.sit_on)
      break
    case 'add_prop':
      c.asset = pick(raw.asset, 'asset', ASSETS, i, true)
      placement(true)
      c.rotation_deg = optNum(raw.rotation_deg, 'rotation_deg', i)
      c.image_ref = optStr(raw.image_ref, 'image_ref', i)
      if (c.asset === 'image_board' && !c.image_ref) fail(i, 'image_board requires image_ref.')
      if (c.asset !== 'image_board' && c.image_ref) fail(i, 'image_ref is only valid for image_board.')
      break
    case 'add_camera':
      camera()
      break
    case 'add_empty_object':
      c.at = at(raw.at, 'at', i, true)
      break
    case 'add_group':
      c.members = members(raw.members, i)
      break
    case 'update':
      character()
      placement(false)
      camera()
      c.asset = pick(raw.asset, 'asset', ASSETS, i)
      c.rotation_deg = optNum(raw.rotation_deg, 'rotation_deg', i)
      c.image_ref = optStr(raw.image_ref, 'image_ref', i)
      c.members = present(raw.members) ? members(raw.members, i) : undefined
      if (!UPDATE.some((k) => present(c[k as keyof Command]))) fail(i, 'update requires at least one semantic field.')
      break
    case 'set_environment':
      c.panorama_ref = optStr(raw.panorama_ref, 'panorama_ref', i)
      c.sky_color = color(raw.sky_color, 'sky_color', i)
      if (!c.panorama_ref && !c.sky_color) fail(i, 'set_environment requires panorama_ref or sky_color.')
      break
    case 'set_duration':
      c.seconds = num(raw.seconds, 'seconds', i)
      if (c.seconds < 1 || c.seconds > 15) fail(i, 'seconds must be within [1, 15].')
      break
    case 'animate_character':
      c.keyframes = keyframes(raw.keyframes, i, 'character')
      if (present(raw.walk_cycle) && typeof raw.walk_cycle !== 'boolean') fail(i, 'walk_cycle must be boolean.')
      c.walk_cycle = typeof raw.walk_cycle === 'boolean' ? raw.walk_cycle : undefined
      c.path = pick(raw.path, 'path', PATHS, i)
      break
    case 'animate_camera':
      c.keyframes = present(raw.keyframes) ? keyframes(raw.keyframes, i, 'camera') : undefined
      c.moves = present(raw.moves) ? moves(raw.moves, i) : undefined
      if (!c.keyframes?.length && !c.moves?.length) fail(i, 'animate_camera requires keyframes or moves.')
      break
    case 'capture':
      c.views = pick(raw.views, 'views', VIEWS, i) ?? 'current'
      c.aspect_ratio = pick(raw.aspect_ratio, 'aspect_ratio', ASPECTS, i) ?? '16:9'
      break
    case 'record':
      c.aspect_ratio = pick(raw.aspect_ratio, 'aspect_ratio', ASPECTS, i) ?? '16:9'
      c.resolution = pick(raw.resolution, 'resolution', RESOLUTIONS, i) ?? '720p'
      c.continue_from = optStr(raw.continue_from, 'continue_from', i)
      break
  }
  return c
}

export function validate(raw: unknown): Args {
  if (!isObject(raw)) throw new DirectorError('invalid_arguments', 'director_apply arguments must be an object.')
  const extra = Object.keys(raw).find((k) => !['base_revision', 'commands', 'target_node'].includes(k))
  if (extra) throw new DirectorError('invalid_arguments', `${extra} is not a director_apply argument.`)
  if (!Array.isArray(raw.commands) || raw.commands.length < 1 || raw.commands.length > 50) throw new DirectorError('invalid_command_count', 'director_apply requires 1-50 commands.')
  let base: string | undefined
  if (present(raw.base_revision)) {
    if (typeof raw.base_revision !== 'string' || !raw.base_revision.trim()) throw new DirectorError('invalid_arguments', 'base_revision must be a non-empty string when provided.')
    base = raw.base_revision.trim()
    if (base.length > 256) throw new DirectorError('invalid_arguments', 'base_revision is too long.')
  }
  let outputs = false
  const commands = raw.commands.map((c, i) => {
    const cmd = command(c, i)
    const output = cmd.op === 'capture' || cmd.op === 'record'
    if (outputs && !output) throw new DirectorError('output_order', 'capture and record commands must form the batch suffix.', i)
    outputs ||= output
    return cmd
  })
  return { commands, base_revision: base, target_node: typeof raw.target_node === 'string' ? raw.target_node : undefined }
}
