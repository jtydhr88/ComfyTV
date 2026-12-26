import { annotated, uploadFile, viewUrl, type FileRef, type PromptGraph } from '@/director3d/host/api'
import { promptHistory, queuePrompt, waitForFiles, waitForText } from '@/director3d/host/queue'
import { imageDims } from '@/director3d/host/media'
import type { Character, Composition, SamSkinnedMesh, Vec3 } from '@/director3d/model'
import { facingYaw } from '@/director3d/ops'
import { mediaSrc } from '@/utils/mediaSrc'

export const BODY_MODEL = 'sam_3d_body_dinov3_bf16.safetensors'
export const DETR_MODEL = 'rt_detr_v4-x-hgnet_fp32.safetensors'
const MAX_PEOPLE = 8

const MHR_NAMES: Record<number, string> = {
  0: 'body_world', 1: 'root',
  2: 'l_upleg', 3: 'l_lowleg', 4: 'l_foot', 18: 'r_upleg', 19: 'r_lowleg', 20: 'r_foot',
  34: 'c_spine0', 35: 'c_spine1', 36: 'c_spine2', 37: 'c_spine3',
  38: 'r_clavicle', 39: 'r_uparm', 40: 'r_lowarm', 41: 'r_wrist',
  74: 'l_clavicle', 75: 'l_uparm', 76: 'l_lowarm', 77: 'l_wrist',
  110: 'c_neck', 113: 'c_head', 114: 'c_jaw',
}

interface Box { x: number; y: number; width: number; height: number }

export async function detectPeople(image: string): Promise<Box[]> {
  const id = await queuePrompt({
    d1: { class_type: 'LoadImage', inputs: { image: annotated(image) } },
    d2: { class_type: 'UNETLoader', inputs: { unet_name: DETR_MODEL, weight_dtype: 'default' } },
    d3: { class_type: 'RTDETR_detect', inputs: { model: ['d2', 0], image: ['d1', 0], threshold: 0.5, class_name: 'person', max_detections: MAX_PEOPLE } },
    d4: { class_type: 'PreviewAny', inputs: { source: ['d3', 0] } },
  })
  const found = [JSON.parse(await waitForText(id, 'd4'))].flat(2) as Box[]
  return found.filter((b) => b?.width > 0 && b?.height > 0).slice(0, MAX_PEOPLE).sort((a, b) => a.x - b.x)
}

export function patchGlb(buf: ArrayBuffer): { glb: Blob; info: Omit<SamSkinnedMesh, 'format' | 'url'> } {
  const view = new DataView(buf)
  const jsonLen = view.getUint32(12, true)
  const g = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jsonLen)))
  const skin = g.skins?.[0]
  if (!skin) throw new Error('SAM 3D Body returned a mesh without a skeleton')
  const jointNames: string[] = skin.joints.map((node: number, i: number) => (g.nodes[node].name = MHR_NAMES[i] ?? `mhr_${String(i).padStart(3, '0')}`))
  delete g.animations
  const prim = g.meshes[0].primitives[0]
  const pos = g.accessors[prim.attributes.POSITION]
  const json = new TextEncoder().encode(JSON.stringify(g))
  const padded = new Uint8Array(Math.ceil(json.length / 4) * 4).fill(0x20)
  padded.set(json)
  const rest = new Uint8Array(buf, 20 + jsonLen)
  const head = new DataView(new ArrayBuffer(20))
  head.setUint32(0, 0x46546c67, true)
  head.setUint32(4, 2, true)
  head.setUint32(8, 20 + padded.length + rest.length, true)
  head.setUint32(12, padded.length, true)
  head.setUint32(16, 0x4e4f534a, true)
  return {
    glb: new Blob([head.buffer, padded, rest], { type: 'model/gltf-binary' }),
    info: {
      rig: 'mhr', jointNames, jointCount: jointNames.length, vertexCount: pos.count,
      faceCount: prim.indices != null ? Math.round(g.accessors[prim.indices].count / 3) : undefined, height: +(pos.max[1] - pos.min[1]).toFixed(3),
    },
  }
}

export async function reconstructBodies(image: string, boxes: (Box | null)[]): Promise<(SamSkinnedMesh | null)[]> {
  const graph: PromptGraph = {
    b1: { class_type: 'LoadImage', inputs: { image: annotated(image) } },
    b2: { class_type: 'SAM3DBody_Loader', inputs: { model_file: BODY_MODEL } },
  }
  const tag = Math.random().toString(36).slice(2, 8)
  const saves = boxes.map((box, i) => {
    if (!box) return null
    const n = `p${i}`
    graph[`${n}b`] = { class_type: 'PrimitiveBoundingBox', inputs: { ...box } }
    graph[`${n}p`] = { class_type: 'SAM3DBody_Predict', inputs: { sam3d_body_model: ['b2', 0], image: ['b1', 0], bboxes: [`${n}b`, 0], run_hand_refinement: true, fov: 0, batch_size: 8 } }
    graph[`${n}f`] = {
      class_type: 'BuildPoseFile',
      inputs: {
        pose_data: [`${n}p`, 0], format: 'glb', 'format.mesh_style': 'body_mesh', 'format.mesh_style.bone_vis': 'off', 'format.mesh_style.shader': 'default',
        'format.bone_smooth_window': 0, sam3d_body_model: ['b2', 0], fps: 24, camera_translation: 'off', track_index: 0,
      },
    }
    graph[`${n}s`] = { class_type: 'SaveGLB', inputs: { mesh: [`${n}f`, 0], filename_prefix: `comfytv/sam3d/${tag}_${i}` } }
    return `${n}s`
  })
  const last = saves.filter(Boolean).at(-1)
  if (!last) return boxes.map(() => null)
  const id = await queuePrompt(graph)
  await waitForFiles(id, last)
  const outputs = (await promptHistory(id)).outputs as Record<string, { '3d'?: FileRef[] }>
  return Promise.all(saves.map(async (node, i) => {
    const file = node && outputs[node]?.['3d']?.[0]
    if (!file) return null
    const { glb, info } = patchGlb(await (await fetch(mediaSrc(viewUrl(file)))).arrayBuffer())
    return { format: 'glb' as const, url: await uploadFile(glb, `sam3d_${tag}_${i}.glb`), ...info }
  }))
}

export async function boxesFor(image: string, bboxes: ([number, number, number, number] | undefined)[]): Promise<(Box | null)[]> {
  const [w, h] = await imageDims(image)
  const pixel = ([x1, y1, x2, y2]: [number, number, number, number]): Box => ({
    x: Math.round(x1 * w), y: Math.round(y1 * h), width: Math.max(1, Math.round((x2 - x1) * w)), height: Math.max(1, Math.round((y2 - y1) * h)),
  })
  if (bboxes.every(Boolean)) return bboxes.map((b) => pixel(b!))
  const found = await detectPeople(image)
  let next = 0
  return bboxes.map((b) => (b ? pixel(b) : found[next++] ?? null))
}

export function withMeshes(c: Composition, ids: string[], meshes: (SamSkinnedMesh | null)[], camera?: Vec3): Composition {
  const byId = new Map(ids.map((id, i) => [id, meshes[i]]))
  return {
    ...c,
    characters: c.characters.map((ch): Character => {
      const mesh = byId.get(ch.id)
      if (!mesh) return ch
      return {
        ...ch, bodyType: 'mannequin', modelName: 'SAM 3D Body', modelUrl: mesh.url, samSkinnedMesh: mesh, samBoneAdjustments: {}, poseSkeleton: undefined,
        scale: { x: 1, y: 1, z: 1 }, rotation: { ...ch.rotation, y: camera ? facingYaw(ch.position, camera) : 0 }, useMannequin: false,
      }
    }),
  }
}
