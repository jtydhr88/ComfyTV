import { shortId } from '@/director3d/host/id'

export interface Vec3 { x: number; y: number; z: number }

export type BodyType = 'mannequin' | 'female' | 'muscular' | 'slim' | 'broad' | 'child' | 'teen' | 'chibi' | 'sam_mannequin'

export type PoseId = 'stand' | 'tpose' | 'walk' | 'run' | 'sit' | 'crouch' | 'one_knee' | 'two_knees' | 'hands_hips' | 'lean' | 'bow' | 'think'
  | 'fight' | 'kick' | 'throw' | 'push' | 'wave' | 'stretch' | 'arms_crossed' | 'phone'

export interface JointAngles {
  body: { bend: number; turn: number; tilt: number }
  torso: { bend: number; turn: number; tilt: number }
  head: { nod: number; turn: number; tilt: number }
  l_arm: { raise: number; straddle: number; turn: number }
  r_arm: { raise: number; straddle: number; turn: number }
  l_elbow: { bend: number }
  r_elbow: { bend: number }
  l_leg: { raise: number; straddle: number; turn: number }
  r_leg: { raise: number; straddle: number; turn: number }
  l_knee: { bend: number }
  r_knee: { bend: number }
}

export type Joint = keyof JointAngles

export interface SamSkinnedMesh { format: 'glb'; url: string; rig?: string; jointNames?: string[]; vertexCount?: number; faceCount?: number; jointCount?: number; height?: number }

interface PoseSkeleton { format?: string; keypoints3d: Record<string, Vec3>; keypoints2d?: Record<string, { x: number; y: number }> }

export type BoneAdjustments = Record<string, { rotation: Vec3; translation: Vec3 }>

export interface Character {
  id: string
  label: string
  color: string
  bodyType: BodyType
  animalType?: 'wolf'
  modelUrl?: string
  modelName?: string
  pose: PoseId | 'custom'
  jointAngles: JointAngles
  position: Vec3
  rotation: Vec3
  scale: Vec3
  uniformScale: number
  shadowEnabled: boolean
  visible: boolean
  locked: boolean
  panoramaGroundSnapEnabled?: boolean
  useMannequin?: boolean
  samSkinnedMesh?: SamSkinnedMesh
  samBoneAdjustments?: Record<string, Vec3>
  boneAdjustments?: BoneAdjustments
  poseSkeleton?: PoseSkeleton
}

export type PropAssetId = 'mesh_cube' | 'mesh_sphere' | 'mesh_cylinder' | 'mesh_torus' | 'mesh_cone' | 'mesh_pyramid' | 'chair' | 'sofa' | 'square_table'
  | 'round_table' | 'wall_2m' | 'wall_3m' | 'column' | 'staircase' | 'tree_small' | 'tree_large' | 'rock' | 'bush' | 'car' | 'bicycle' | 'streetlamp'
  | 'bench' | 'trash_bin' | 'arrow' | 'area_marker' | 'image_board' | 'model' | 'light_point' | 'light_spot'

export interface Prop {
  id: string
  label: string
  assetId: PropAssetId
  position: Vec3
  rotation: Vec3
  scale: Vec3
  uniformScale: number
  color?: string
  intensity?: number
  spotAngle?: number
  imageUrl?: string
  modelUrl?: string
  modelName?: string
  visible: boolean
  locked: boolean
}

export interface Screenshot {
  id: string
  label: string
  imageUrl: string
  createdAt: number
  cameraId: string
  hasPanorama: boolean
  panoramaSource: string
  panoramaUuid?: string
}

export interface Camera {
  id: string
  label: string
  position: Vec3
  lookAtTarget: string
  lookAt: Vec3
  cameraRotation: Vec3
  cameraQuaternion?: [number, number, number, number]
  fov: number
  zoom: number
  followTargetId?: string
  followViewMode?: 'thirdPerson' | 'firstPerson'
  followOffset?: Vec3
  visible: boolean
  locked: boolean
  screenshots: Screenshot[]
}

export interface EmptyObject { id: string; label: string; position: Vec3; visible?: boolean; locked?: boolean }

type MemberKind = 'character' | 'prop' | 'emptyObject' | 'camera'

export interface Group { id: string; label: string; members: { kind: MemberKind; id: string }[]; characterIds: string[] }

export interface SpaceSettings {
  kind: 'mesh' | 'splat'
  url: string
  name: string
  format?: 'glb' | 'ply' | 'splat' | 'spz' | 'ksplat'
  shDegree: 0 | 1 | 2
  position: Vec3
  rotation: Vec3
  scale: Vec3
  groundSnap: boolean
  sourcePanorama?: string
}

export interface Lighting { key: number; keyColor: string; keyAzimuth: number; keyElevation: number; fill: number; ambient: number }

export interface Environment {
  lighting?: Lighting
  panoramaUrl: string
  skyColor: string
  groundVisible: boolean
  groundOpacity: number
  groundHeight: number
  panoramaRotationY: number
  panoramaRadius: number
  sceneScale: number
  sceneTranslation: Vec3
  sceneRotation: Vec3
  space?: SpaceSettings
}

export type Interpolation = 'linear' | 'catmullRom'
export type TrackProperty = 'position' | 'rotation' | 'scale' | 'lookAt' | 'fov' | 'quaternion' | 'pose'

export interface SpeedCurve { preset: 'linear' | 'easeIn' | 'easeOut' | 'easeInOut' | 'smooth' | 'custom'; x1: number; y1: number; x2: number; y2: number }

export interface BezierPoint { anchor: Vec3; in?: Vec3; out?: Vec3; handleMode?: 'vertex' | 'symmetric' | 'asymmetric'; timeRatio?: number }

export interface MotionPath {
  id: string
  name?: string
  enabled: boolean
  start: number
  end: number
  editable?: false
  points: Vec3[]
  bezierPoints?: BezierPoint[]
  orientToPath: boolean
  offset?: Vec3
}

export interface TrackBase {
  id: string
  targetId: string
  interpolation: Interpolation
  speedCurve?: SpeedCurve
  speedCurveSegments?: { propertyKey: TrackProperty; start: number; end: number; curve: SpeedCurve }[]
  motionPathId?: string
  motionPathStart?: number
  motionPathEnd?: number
  motionPathOffset?: Vec3
  motionPath?: MotionPath
}

export interface TransformKey { time: number; position?: Vec3; rotation?: Vec3; scale?: Vec3 }

export type LibraryMotion = 'walk' | 'run' | 'wave'

export interface MotionClip {
  id: string
  motion: LibraryMotion
  start: number
  end: number
  speed?: number
}

export interface CharacterTrack extends TrackBase {
  transformKeyframes: TransformKey[]
  poseKeyframes: { time: number; jointAngles: JointAngles }[]
  motionClips: MotionClip[]
  autoWalk: boolean
}

export interface PropTrack extends TrackBase { keyframes: TransformKey[] }

interface GroupTrack extends PropTrack { memberOffsets?: Record<string, Vec3> }

export interface CameraKey { time: number; position?: Vec3; quaternion?: [number, number, number, number]; lookAt?: Vec3; fov?: number }

export interface CameraTrack extends TrackBase { name: string; keyframes: CameraKey[] }

export interface SceneTimeline {
  version: 1
  duration: number
  characterTracks: CharacterTrack[]
  propTracks: PropTrack[]
  cameraTracks: CameraTrack[]
  groupTracks: GroupTrack[]
  motionPaths: MotionPath[]
  activeCameraTrackId: string | null
}

export interface Composition {
  characters: Character[]
  props: Prop[]
  cameras: Camera[]
  emptyObjects: EmptyObject[]
  characterGroups: Group[]
  characterSources?: { characterId: string; sourceIndex: number; imageBBox?: [number, number, number, number] }[]
  animation: SceneTimeline
  environment: Environment
  aspectRatio: number | null
  plugin?: DirectorPlugin
}

interface DirectorPlugin { code: string; enabled: boolean }

export type EntityKind = 'character' | 'prop' | 'camera' | 'emptyObject' | 'group'

export interface EntityRef { kind: EntityKind; id: string }

export type PanoramaSource = 'local_upload' | 'generation_history' | 'image_to_panorama' | 'canvas_connection' | 'none'

export interface DirectorPanorama { url: string; source: PanoramaSource; nodeId: string }

export const MAIN_CAMERA_ID = 'director-main-camera'
export const MAIN_CAMERA_TRACK_ID = 'director-main-camera-track'
export const MAX_DURATION = 15
export const DEFAULT_CAMERA_POSITION: Vec3 = { x: 0, y: 2.2, z: 10 }
export const DEFAULT_CAMERA_LOOK_AT: Vec3 = { x: 0, y: 1.2, z: 0 }
export const DEFAULT_SKY = '#060608'
export const CHARACTER_COLORS = ['#4F8EF7', '#F75353', '#34C759', '#FF9F0A', '#AF52DE', '#FF2D55', '#5AC8FA', '#FFD60A']
export const ASPECTS: (number | null)[] = [null, 21 / 9, 16 / 9, 4 / 3, 1, 3 / 4, 9 / 16]

export const vec = (x = 0, y = 0, z = 0): Vec3 => ({ x, y, z })
export const mainCamera = (c: Pick<Composition, 'cameras'>): Camera | undefined => c.cameras.find((e) => e.id === MAIN_CAMERA_ID) ?? c.cameras[0]
export const newId = () => shortId().slice(0, 8)

export const DEFAULT_JOINT_ANGLES: JointAngles = {
  body: { bend: 0, turn: 0, tilt: 0 },
  torso: { bend: 2, turn: 0, tilt: 0 },
  head: { nod: -10, turn: 0, tilt: 0 },
  l_arm: { raise: -5, straddle: 7, turn: 0 },
  r_arm: { raise: -5, straddle: 7, turn: 0 },
  l_elbow: { bend: 15 },
  r_elbow: { bend: 15 },
  l_leg: { raise: 0, straddle: 0, turn: 0 },
  r_leg: { raise: 0, straddle: 0, turn: 0 },
  l_knee: { bend: 0 },
  r_knee: { bend: 0 },
}

export const cloneAngles = (a: JointAngles): JointAngles => JSON.parse(JSON.stringify(a))

function emptyTimeline(): SceneTimeline {
  return { version: 1, duration: 10, characterTracks: [], propTracks: [], cameraTracks: [], groupTracks: [], motionPaths: [], activeCameraTrackId: null }
}

function defaultEnvironment(): Environment {
  return {
    panoramaUrl: '', skyColor: DEFAULT_SKY, groundVisible: true, groundOpacity: 0.4, groundHeight: 0, panoramaRotationY: 0, panoramaRadius: 60,
    sceneScale: 3, sceneTranslation: vec(), sceneRotation: vec(),
  }
}

export function newCamera(label: string, at: Partial<Camera> = {}): Camera {
  return {
    id: newId(), label, position: { ...DEFAULT_CAMERA_POSITION }, lookAtTarget: '', lookAt: { ...DEFAULT_CAMERA_LOOK_AT }, cameraRotation: vec(),
    fov: 50, zoom: 1, visible: true, locked: false, screenshots: [], ...at,
  }
}

export function newComposition(cameraLabel: string): Composition {
  return {
    characters: [], props: [], cameras: [{ ...newCamera(cameraLabel), id: MAIN_CAMERA_ID }], emptyObjects: [], characterGroups: [],
    animation: emptyTimeline(), environment: defaultEnvironment(), aspectRatio: null,
  }
}

const num = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback)
const asVec = (v: Partial<Vec3> | undefined, d: number): Vec3 => ({ x: num(v?.x, d), y: num(v?.y, d), z: num(v?.z, d) })

function normalizeAngles(a: Partial<Record<Joint, Record<string, number>>> | undefined): JointAngles {
  const out = cloneAngles(DEFAULT_JOINT_ANGLES)
  for (const joint of Object.keys(out) as Joint[]) {
    const target = out[joint] as Record<string, number>
    for (const k of Object.keys(target)) target[k] = num(a?.[joint]?.[k], target[k])
  }
  return out
}

function oneCameraTrack(cameras: Camera[], tl: SceneTimeline): SceneTimeline {
  const main = mainCamera({ cameras })!
  const track = tl.cameraTracks.find((tr) => tr.id === tl.activeCameraTrackId) ?? tl.cameraTracks.find((tr) => tr.targetId === main.id) ?? tl.cameraTracks[0]
  return track ? { ...tl, cameraTracks: [{ ...track, targetId: main.id }], activeCameraTrackId: track.id } : { ...tl, activeCameraTrackId: null }
}

export function normalizeComposition(raw: Partial<Composition> | undefined, cameraLabel: string): Composition {
  const base = newComposition(cameraLabel)
  if (!raw) return base
  const env = { ...base.environment, ...raw.environment }
  const characters = (raw.characters ?? []).map((c) => ({
    ...c, jointAngles: normalizeAngles(c.jointAngles as never), position: asVec(c.position, 0), rotation: asVec(c.rotation, 0), scale: asVec(c.scale, 1),
    uniformScale: num(c.uniformScale, 1), visible: c.visible !== false, locked: !!c.locked, shadowEnabled: !!c.shadowEnabled, pose: c.pose ?? 'custom',
  }))
  const props = (raw.props ?? []).map((p) => ({
    ...p,
    position: asVec(p.position, 0),
    rotation: asVec(p.rotation, 0),
    scale: asVec(p.scale, 1),
    uniformScale: num(p.uniformScale, 1),
    visible: p.visible !== false,
    locked: !!p.locked,
  }))
  const cameras = (raw.cameras ?? []).map((c) => ({ ...newCamera(c.label), ...c, screenshots: c.screenshots ?? [] }))
  if (!cameras.length) cameras.push(base.cameras[0])
  return {
    ...raw,
    characters,
    props,
    cameras,
    emptyObjects: (raw.emptyObjects ?? []).map((e) => ({ ...e, position: asVec(e.position, 0) })),
    characterGroups: raw.characterGroups ?? [],
    animation: oneCameraTrack(cameras, { ...emptyTimeline(), ...raw.animation }),
    environment: { ...env, sceneTranslation: asVec(env.sceneTranslation, 0), sceneRotation: asVec(env.sceneRotation, 0) },
    aspectRatio: raw.aspectRatio ?? null,
  }
}

export function entityOf(c: Composition, ref: EntityRef): Character | Prop | Camera | EmptyObject | Group | undefined {
  const list = { character: c.characters, prop: c.props, camera: c.cameras, emptyObject: c.emptyObjects, group: c.characterGroups }[ref.kind] as { id: string }[]
  return list.find((e) => e.id === ref.id) as never
}

export function findEntity(c: Composition, id: string): EntityRef | null {
  if (c.characters.some((e) => e.id === id)) return { kind: 'character', id }
  if (c.props.some((e) => e.id === id)) return { kind: 'prop', id }
  if (c.cameras.some((e) => e.id === id)) return { kind: 'camera', id }
  if (c.emptyObjects.some((e) => e.id === id)) return { kind: 'emptyObject', id }
  if (c.characterGroups.some((e) => e.id === id)) return { kind: 'group', id }
  return null
}

export function isSceneEmpty(c: Composition): boolean {
  return !c.characters.length && !c.props.length && !c.emptyObjects.length && c.cameras.length <= 1 && !c.environment.panoramaUrl && !c.environment.space
}
