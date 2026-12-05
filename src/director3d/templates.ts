import { MAIN_CAMERA_ID, cloneAngles, newComposition, vec, type Composition, type PoseId, type PropAssetId } from '@/director3d/model'
import { addCamera, addCharacter, addProp, facingYaw } from '@/director3d/ops'
import { CAMERA_PRESETS, POSES } from '@/director3d/presets'
import { seatPlace } from '@/director3d/seating'

export const TEMPLATES = ['blank', 'dialogue2', 'dialogue3', 'chase', 'interview', 'lecture', 'meeting', 'monologue', 'outdoorWalk'] as const
export type TemplateId = (typeof TEMPLATES)[number]

type Spot = [number, number, number?, PoseId?]

interface Template { people: Spot[]; face?: [number, number]; props?: [PropAssetId, number, number][]; cameras: string[] }

const SPECS: Record<TemplateId, Template> = {
  blank: { people: [], cameras: [] },
  dialogue2: { people: [[-0.8, 0], [0.8, 0]], face: [0, 0], cameras: ['front_medium'] },
  dialogue3: { people: [[0, -0.8], [-0.9, 0.5], [0.9, 0.5]], face: [0, 0], cameras: ['front_wide'] },
  chase: { people: [[0, -1.5, 0, 'run'], [0, 1.5, 0, 'run']], cameras: ['side_tracking', 'low_angle'] },
  interview: { people: [[-0.9, 0, 90, 'sit'], [0.9, 0, -90, 'sit']], props: [['round_table', 0, 0]], cameras: ['over_shoulder_l', 'over_shoulder_r'] },
  lecture: { people: [[0, -2, 0], [-1.2, 1, 180, 'sit'], [0, 1, 180, 'sit'], [1.2, 1, 180, 'sit']], cameras: ['front_wide'] },
  meeting: { people: [[0, -1, 0, 'sit'], [1, 0, 0, 'sit'], [0, 1, 0, 'sit'], [-1, 0, 0, 'sit']], face: [0, 0], props: [['square_table', 0, 0]], cameras: ['top_45'] },
  monologue: { people: [[0, 0]], cameras: ['front_closeup'] },
  outdoorWalk: { people: [[0, -0.4, 90, 'walk'], [0, 0.4, 90, 'walk']], cameras: ['front_medium'] },
}

export function applyTemplate(current: Composition, id: TemplateId, cameraLabel: string): Composition {
  const spec = SPECS[id]
  const base = newComposition(cameraLabel)
  let c: Composition = {
    ...base,
    environment: current.environment,
    aspectRatio: current.aspectRatio,
    cameras: [{ ...base.cameras[0], label: current.cameras.find((e) => e.id === MAIN_CAMERA_ID)?.label ?? cameraLabel }],
  }
  for (const [asset, x, z] of spec.props ?? []) c = addProp(c, asset, vec(x, 0, z))[0]
  for (const [x, z, yaw, pose] of spec.people) {
    const at = vec(x, 0, z)
    const turn = spec.face ? facingYaw(at, vec(spec.face[0], 0, spec.face[1])) : yaw ?? 0
    let place = { position: at, rotation: vec(0, turn, 0) }
    if (pose === 'sit') {
      const [next, chairId] = addProp(c, 'chair', at, { rotation: vec(0, turn, 0) })
      c = next
      place = seatPlace(c.props.find((p) => p.id === chairId)!)
    }
    c = addCharacter(c, 'mannequin', place.position, place.rotation.y, pose ? { pose, jointAngles: cloneAngles(POSES[pose]) } : {})[0]
  }
  spec.cameras.forEach((name, i) => {
    const preset = CAMERA_PRESETS.find((p) => p.id === name)!
    const pose = { position: { ...preset.position }, lookAt: { ...preset.lookAt }, fov: preset.fov }
    if (i === 0) c = { ...c, cameras: [{ ...c.cameras[0], ...pose }] }
    else c = addCamera(c, pose)[0]
  })
  return c
}

export const hasContent = (c: Composition) => c.characters.length > 0 || c.props.length > 0 || c.cameras.length > 1 || c.emptyObjects.length > 0
