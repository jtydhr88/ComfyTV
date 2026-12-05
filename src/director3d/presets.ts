import { DEFAULT_JOINT_ANGLES, type BodyType, type JointAngles, type PoseId, type PropAssetId, type Vec3 } from '@/director3d/model'

export interface Proportions { head: number; neck: number; torso: number; chest: number; arms: number; legs: number; thick: number; hands: number; feet: number }

export interface BodyPreset {
  id: Exclude<BodyType, 'sam_mannequin'>
  model: string
  scale: number
  width: number
  shape?: Partial<Proportions>
}

export const BODIES: BodyPreset[] = [
  { id: 'mannequin', model: 'mannequin-regular-m', scale: 1.03, width: 1 },
  { id: 'female', model: 'mannequin-regular-f', scale: 0.94, width: 1 },
  { id: 'muscular', model: 'mannequin-hero-m', scale: 1.14, width: 1 },
  { id: 'slim', model: 'mannequin-hero-f', scale: 0.97, width: 0.9 },
  { id: 'teen', model: 'mannequin-teen-m', scale: 0.86, width: 1 },
  { id: 'child', model: 'mannequin-teen-f', scale: 0.66, width: 1, shape: { head: 1.3, neck: 0.7, torso: 0.9, chest: 0.98, arms: 0.84, legs: 0.8, thick: 1.05, hands: 0.95, feet: 0.95 } },
  { id: 'broad', model: 'mannequin-regular-m', scale: 1, width: 1.22 },
  { id: 'chibi', model: 'mannequin-teen-m', scale: 0.5, width: 1, shape: { head: 2.3, neck: 0.35, torso: 0.66, chest: 1.45, arms: 0.62, legs: 0.42, thick: 1.4, hands: 1.5, feet: 1.6 } },
]

export const bodyPreset = (id: BodyType) => BODIES.find((b) => b.id === id) ?? BODIES[0]

const angles = (n: number[]): JointAngles => ({
  body: { bend: n[0], turn: n[1], tilt: n[2] },
  torso: { bend: n[3], turn: n[4], tilt: n[5] },
  head: { nod: n[6], turn: n[7], tilt: n[8] },
  l_arm: { raise: n[9], straddle: n[10], turn: n[11] },
  r_arm: { raise: n[12], straddle: n[13], turn: n[14] },
  l_elbow: { bend: n[15] },
  r_elbow: { bend: n[16] },
  l_leg: { raise: n[17], straddle: n[18], turn: n[19] },
  r_leg: { raise: n[20], straddle: n[21], turn: n[22] },
  l_knee: { bend: n[23] },
  r_knee: { bend: n[24] },
})

export const POSES: Record<PoseId, JointAngles> = {
  stand: angles([0, 0, 0, 2, 0, 0, -10, 0, 0, -5, 12, 0, -5, 14, 0, 15, 15, 0, 0, 0, 0, 0, 0, 0, 0]),
  tpose: angles([0, 0, 0, 0, 0, 0, 0, 0, 0, 16, 60, 40, 22, 54, 41, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
  walk: angles([0, 0, 0, 3, 5, 0, -5, 0, 0, 40, 9, 0, -8, 27, -4, 37, 26, -10, 0, 0, 36, -2, 0, 22, 41]),
  run: angles([-2, 0, 0, 3, 5, 0, -10, 0, 0, -26, 23, 14, 23, 14, 19, 60, 89, 50, 0, 0, -20, 0, 0, 18, 36]),
  sit: angles([-5, 0, 0, 5, 0, 0, -5, 0, 0, 0, 8, 6, 0, 15, 16, 80, 80, 90, 5, 0, 90, 5, 0, 90, 90]),
  crouch: angles([-3, 0, 0, 45, 0, 0, -15, 0, 0, 39, 8, 26, 20, 15, 30, 87, 100, 100, 15, 16, 90, 15, 16, 104, 97]),
  one_knee: angles([-11, 0, 0, 21, 0, 0, -5, 0, 0, 41, -4, -24, 0, 16, 0, 71, 16, 90, 0, 4, 27, 0, 0, 74, 89]),
  two_knees: angles([8, 0, 0, 6, 0, 0, -5, 0, 0, -5, 7, 0, -5, 10, 0, 15, 15, -10, 0, 0, -9, 0, 0, 108, 104]),
  hands_hips: angles([0, 0, 0, 0, 0, 0, -5, 0, 0, 15, 31, -9, 21, 31, 3, 80, 80, 0, 10, 0, 0, 10, 0, 0, 0]),
  lean: angles([0, 0, -5, -3, 5, -5, -10, 10, -5, -5, 13, 0, -10, 16, 0, 15, 20, 0, 5, 0, 20, 0, 10, 0, 40]),
  bow: angles([0, 0, 0, 45, 0, 0, 20, 0, 0, 13, -7, 0, 3, -5, 10, 5, 5, 0, 0, 0, 0, 0, 0, 0, 0]),
  think: angles([0, 0, 0, 5, -5, 0, 10, -10, 5, 5, 7, 0, 87, -10, 90, 67, 122, 0, 0, 0, 0, 0, 0, 0, 0]),
  fight: angles([5, 15, 0, 8, 10, 0, -5, -15, 0, 60, 30, 0, 40, 25, 0, 110, 100, 10, 15, 10, -5, 15, -10, 25, 30]),
  kick: angles([-4, -7, -1, -5, -10, 5, 5, -10, 0, -20, 30, 0, 20, 25, 0, 40, 35, -10, 0, 0, 80, 0, 0, 10, 20]),
  throw: angles([5, -2, 0, 4, 15, -5, -5, -15, 0, 7, 17, 0, 77, 0, 90, 88, 96, 15, 5, 0, -10, 5, 0, 26, 36]),
  push: angles([-1, 0, 0, 19, 0, 0, -5, 0, 0, 100, 6, 5, 101, 11, 0, 14, 0, 41, 0, 0, -15, 0, 0, 35, 10]),
  wave: angles([0, 0, 0, 2, -10, 0, -5, 15, 5, 0, 6, 0, 62, -10, 90, 62, 94, 0, 0, 0, 0, 0, 0, 0, 0]),
  stretch: angles([-5, 0, 0, -16, 0, 3, -25, 0, 0, 115, -10, 10, 133, -10, -10, 59, 53, 0, 10, 0, 0, 10, 0, 0, 0]),
  arms_crossed: angles([0, 0, 0, 0, 2, 0, -8, 0, 0, 7, 22, 17, 8, 22, 39, 107, 107, 0, 5, 0, 0, 5, 0, 0, 0]),
  phone: angles([0, 0, 0, 5, 0, 0, 17, 0, 0, 55, -10, -4, 24, -10, -13, 89, 43, 0, 5, 0, 0, 5, 0, 0, 0]),
}

export const POSE_IDS = Object.keys(POSES) as PoseId[]

export function waveAngles(time: number): JointAngles {
  const n = Math.sin(time * Math.PI * 3)
  const d = DEFAULT_JOINT_ANGLES
  return { ...d, torso: { ...d.torso, tilt: 1.8 * n }, l_arm: { ...d.l_arm, raise: -8 }, r_arm: { raise: 112 + 10 * n, straddle: -16, turn: 8 }, r_elbow: { bend: 58 + 18 * n } }
}

export interface SliderSpec { joint: keyof JointAngles; key: string; min: number; max: number }

const s = (joint: keyof JointAngles, key: string, min: number, max: number): SliderSpec => ({ joint, key, min, max })

export const POSE_SECTIONS: { id: string; sides?: boolean; sliders: SliderSpec[][] }[] = [
  { id: 'body', sliders: [[s('body', 'bend', -90, 90), s('body', 'turn', -90, 90), s('body', 'tilt', -45, 45)]] },
  { id: 'torso', sliders: [[s('torso', 'bend', -45, 45), s('torso', 'turn', -45, 45), s('torso', 'tilt', -30, 30)]] },
  { id: 'head', sliders: [[s('head', 'nod', -60, 60), s('head', 'turn', -90, 90), s('head', 'tilt', -30, 30)]] },
  {
    id: 'arm',
    sides: true,
    sliders: [
      [s('l_arm', 'raise', -90, 180), s('l_arm', 'straddle', -10, 90), s('l_arm', 'turn', -90, 90)],
      [s('r_arm', 'raise', -90, 180), s('r_arm', 'straddle', -10, 90), s('r_arm', 'turn', -90, 90)],
    ],
  },
  { id: 'elbow', sides: true, sliders: [[s('l_elbow', 'bend', 0, 150)], [s('r_elbow', 'bend', 0, 150)]] },
  {
    id: 'leg',
    sides: true,
    sliders: [
      [s('l_leg', 'raise', -90, 90), s('l_leg', 'straddle', -30, 60), s('l_leg', 'turn', -45, 45)],
      [s('r_leg', 'raise', -90, 90), s('r_leg', 'straddle', -30, 60), s('r_leg', 'turn', -45, 45)],
    ],
  },
  { id: 'knee', sides: true, sliders: [[s('l_knee', 'bend', 0, 150)], [s('r_knee', 'bend', 0, 150)]] },
]

export interface CameraPreset { id: string; position: Vec3; lookAt: Vec3; fov: number }

const cam = (id: string, p: [number, number, number], l: [number, number, number], fov: number): CameraPreset => ({
  id,
  position: { x: p[0], y: p[1], z: p[2] },
  lookAt: { x: l[0], y: l[1], z: l[2] },
  fov,
})

export const CAMERA_PRESETS: CameraPreset[] = [
  cam('front_medium', [0, 1.5, 4], [0, 1.2, 0], 50),
  cam('front_closeup', [0, 1.7, 2], [0, 1.6, 0], 35),
  cam('front_wide', [0, 2.5, 8], [0, 1, 0], 60),
  cam('side_tracking', [4, 1.5, 0], [0, 1.2, 0], 50),
  cam('side_close', [2.5, 1.5, 0], [0, 1.5, 0], 40),
  cam('back_medium', [0, 1.5, -4], [0, 1.2, 0], 50),
  cam('top_wide', [0, 8, 3], [0, 0, 0], 55),
  cam('top_45', [0, 5, 5], [0, 1, 0], 50),
  cam('low_angle', [0, 0.3, 3], [0, 1.8, 0], 45),
  cam('low_wide', [0, 0.5, 5], [0, 1, 0], 70),
  cam('over_shoulder_l', [-0.5, 1.7, 2.5], [0.5, 1.6, 0], 50),
  cam('over_shoulder_r', [0.5, 1.7, 2.5], [-0.5, 1.6, 0], 50),
  cam('birdseye', [0, 12, 0.5], [0, 0, 0], 60),
  cam('dutch', [1, 1.5, 3.5], [0, 1.2, 0], 50),
]

export const PROP_ASSETS: Exclude<PropAssetId, 'model'>[] = [
  'mesh_cube', 'mesh_sphere', 'mesh_cylinder', 'mesh_torus', 'mesh_cone', 'mesh_pyramid', 'chair', 'sofa', 'square_table', 'round_table', 'wall_2m', 'wall_3m',
  'column', 'staircase', 'tree_small', 'tree_large', 'rock', 'bush', 'car', 'bicycle', 'streetlamp', 'bench', 'trash_bin', 'arrow', 'area_marker', 'image_board',
  'light_point', 'light_spot',
]

export const GEOMETRY_ASSETS: PropAssetId[] = ['mesh_cube', 'mesh_sphere', 'mesh_cylinder', 'mesh_torus', 'mesh_cone', 'mesh_pyramid']

export const LIBRARY_ASSETS = PROP_ASSETS.filter((id) => !GEOMETRY_ASSETS.includes(id) && id !== 'image_board' && !id.startsWith('light_'))

export const DEFAULT_PROP_COLOR = '#d7e7ff'

export const MODEL_FORMATS = ['glb', 'gltf', 'obj', 'fbx', 'stl', 'dae']
