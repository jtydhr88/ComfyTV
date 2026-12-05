import * as THREE from 'three'

type Spec = [name: string, parent: string, offset: [number, number, number], radius: number]

const SPECS: Spec[] = [
  ['pelvis', '', [0, 0.95, 0], 0.13],
  ['spine_01', 'pelvis', [0, 0.12, 0], 0.13],
  ['spine_02', 'spine_01', [0, 0.12, 0], 0.14],
  ['spine_03', 'spine_02', [0, 0.14, 0], 0.15],
  ['neck_01', 'spine_03', [0, 0.17, 0], 0.05],
  ['head', 'neck_01', [0, 0.08, 0], 0.1],
  ['head_leaf', 'head', [0, 0.2, 0], 0],
  ['upperarm_l', 'spine_03', [0.19, 0.12, 0], 0.045],
  ['lowerarm_l', 'upperarm_l', [0, -0.28, 0], 0.04],
  ['hand_l', 'lowerarm_l', [0, -0.25, 0], 0.035],
  ['hand_leaf_l', 'hand_l', [0, -0.16, 0], 0],
  ['upperarm_r', 'spine_03', [-0.19, 0.12, 0], 0.045],
  ['lowerarm_r', 'upperarm_r', [0, -0.28, 0], 0.04],
  ['hand_r', 'lowerarm_r', [0, -0.25, 0], 0.035],
  ['hand_leaf_r', 'hand_r', [0, -0.16, 0], 0],
  ['thigh_l', 'pelvis', [0.09, -0.04, 0], 0.07],
  ['calf_l', 'thigh_l', [0, -0.43, 0], 0.055],
  ['foot_l', 'calf_l', [0, -0.42, 0], 0.045],
  ['ball_l', 'foot_l', [0, -0.05, 0.12], 0.04],
  ['ball_leaf_l', 'ball_l', [0, 0, 0.06], 0],
  ['thigh_r', 'pelvis', [-0.09, -0.04, 0], 0.07],
  ['calf_r', 'thigh_r', [0, -0.43, 0], 0.055],
  ['foot_r', 'calf_r', [0, -0.42, 0], 0.045],
  ['ball_r', 'foot_r', [0, -0.05, 0.12], 0.04],
  ['ball_leaf_r', 'ball_r', [0, 0, 0.06], 0],
]

const UP = new THREE.Vector3(0, 1, 0)

export function proceduralHuman(): THREE.Object3D {
  const root = new THREE.Group()
  const bones = new Map<string, THREE.Object3D>([['', root]])
  for (const [name, parent, [x, y, z]] of SPECS) {
    const bone = new THREE.Bone()
    bone.name = name
    bone.position.set(x, y, z)
    bones.get(parent)!.add(bone)
    bones.set(name, bone)
  }
  for (const [, parent, offset] of SPECS) {
    const radius = SPECS.find((s) => s[0] === parent)?.[3] ?? 0
    if (!parent || !radius) continue
    const dir = new THREE.Vector3(...offset)
    const length = dir.length()
    const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, Math.max(length - radius, 0.01), 4, 12))
    mesh.name = `${parent}-segment`
    mesh.position.copy(dir).multiplyScalar(0.5)
    mesh.quaternion.setFromUnitVectors(UP, dir.normalize())
    bones.get(parent)!.add(mesh)
  }
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 16))
  head.name = 'head-ball'
  head.position.y = 0.1
  bones.get('head')!.add(head)
  return root
}
