import { cloneAngles, DEFAULT_JOINT_ANGLES, type JointAngles, type LibraryMotion } from '@/director3d/model'
import { waveAngles } from '@/director3d/presets'

const RATE = 10.5
const RUN = 1.55
export const GAIT_PERIOD = (2 * Math.PI) / RATE

export function gaitAngles(time: number): JointAngles {
  const d = DEFAULT_JOINT_ANGLES
  const z = time * RATE
  const n = Math.sin(z)
  const dip = (1 - Math.cos(2 * z)) * 0.5
  return {
    ...d,
    body: { ...d.body, bend: d.body.bend + 1.5 + 1.2 * dip, tilt: d.body.tilt + 1.1 * n },
    torso: { ...d.torso, turn: d.torso.turn - 2.8 * n, tilt: d.torso.tilt - 0.8 * n },
    l_arm: { ...d.l_arm, raise: d.l_arm.raise + 20 * n },
    r_arm: { ...d.r_arm, raise: d.r_arm.raise - 20 * n },
    l_elbow: { bend: d.l_elbow.bend + 8 + 5 * Math.max(0, n) },
    r_elbow: { bend: d.r_elbow.bend + 8 + 5 * Math.max(0, -n) },
    l_leg: { ...d.l_leg, raise: d.l_leg.raise - 24 * n },
    r_leg: { ...d.r_leg, raise: d.r_leg.raise + 24 * n },
    l_knee: { bend: d.l_knee.bend + 24 * Math.max(0, -n) + 4 * dip },
    r_knee: { bend: d.r_knee.bend + 24 * Math.max(0, n) + 4 * dip },
  }
}

export function motionAngles(motion: LibraryMotion, time: number): JointAngles {
  return motion === 'wave' ? waveAngles(time) : gaitAngles(motion === 'run' ? time * RUN : time)
}

export interface Sway { lift: number; pitch: number; roll: number }

export function gaitSway(time: number): Sway {
  const z = time * RATE
  return { lift: 0.026 * (1 - Math.cos(2 * z)) * 0.5, pitch: 0.45 * Math.sin(2 * z), roll: -1.2 * Math.sin(z) }
}

export function blendAngles(a: JointAngles, b: JointAngles, k: number): JointAngles {
  const out = cloneAngles(a)
  for (const joint of Object.keys(out) as (keyof JointAngles)[]) {
    const from = out[joint] as Record<string, number>
    const to = b[joint] as Record<string, number>
    for (const key of Object.keys(from)) from[key] += ((to[key] ?? 0) - from[key]) * k
  }
  return out
}
