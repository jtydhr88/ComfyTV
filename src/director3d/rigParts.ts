import * as THREE from 'three'

import type { Joint } from '@/director3d/model'
import type { Proportions } from '@/director3d/presets'

export const JOINT_BONES: Record<Joint, string[][]> = {
  body: [['pelvis'], ['hips'], ['hip'], ['root']],
  torso: [['spine_01', 'spine_02', 'spine_03'], ['upperchest'], ['chest'], ['spine2'], ['spine1'], ['spine']],
  head: [['neck_01', 'head'], ['head']],
  l_arm: [['upperarm_l'], ['leftupperarm'], ['leftarm'], ['lupperarm'], ['larm'], ['upperarml'], ['arml']],
  r_arm: [['upperarm_r'], ['rightupperarm'], ['rightarm'], ['rupperarm'], ['rarm'], ['upperarmr'], ['armr']],
  l_elbow: [['lowerarm_l'], ['leftforearm'], ['leftlowerarm'], ['lforearm'], ['llowerarm'], ['forearml'], ['lowerarml']],
  r_elbow: [['lowerarm_r'], ['rightforearm'], ['rightlowerarm'], ['rforearm'], ['rlowerarm'], ['forearmr'], ['lowerarmr']],
  l_leg: [['thigh_l'], ['leftupleg'], ['leftupperleg'], ['leftthigh'], ['lupleg'], ['lupperleg'], ['lthigh'], ['uplegl'], ['upperlegl'], ['thighl']],
  r_leg: [['thigh_r'], ['rightupleg'], ['rightupperleg'], ['rightthigh'], ['rupleg'], ['rupperleg'], ['rthigh'], ['uplegr'], ['upperlegr'], ['thighr']],
  l_knee: [['calf_l'], ['leftleg'], ['leftlowerleg'], ['leftcalf'], ['lleg'], ['llowerleg'], ['lcalf'], ['legl'], ['lowerlegl'], ['calfl']],
  r_knee: [['calf_r'], ['rightleg'], ['rightlowerleg'], ['rightcalf'], ['rleg'], ['rlowerleg'], ['rcalf'], ['legr'], ['lowerlegr'], ['calfr']],
}
export const SHARE: Partial<Record<Joint, number[]>> = { torso: [0.35, 0.35, 0.3], head: [0.4, 0.6] }
export const LIMB_CHILD = { l_arm: 'l_elbow', r_arm: 'r_elbow', l_leg: 'l_knee', r_leg: 'r_knee' } as const
export const LIMB_OF: Partial<Record<Joint, keyof typeof LIMB_CHILD>> = { l_elbow: 'l_arm', r_elbow: 'r_arm', l_knee: 'l_leg', r_knee: 'r_leg' }

export function partSizes(p: Proportions): [string[], THREE.Vector3][] {
  const v = (x: number, y: number, z = x) => new THREE.Vector3(x, y, z)
  return [
    [['spine_01', 'spine_02', 'spine_03'], v(p.chest, p.torso)],
    [['neck_01'], v(Math.max(p.thick, 1), p.neck)],
    [['head'], v(p.head, p.head)],
    [['clavicle_l', 'clavicle_r'], v(1, p.chest)],
    [['upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r'], v(p.thick, p.arms)],
    [['hand_l', 'hand_r'], v(p.hands, p.hands)],
    [['thigh_l', 'thigh_r', 'calf_l', 'calf_r'], v(p.thick, p.legs)],
    [['foot_l', 'foot_r'], v(p.feet, p.feet)],
  ]
}
