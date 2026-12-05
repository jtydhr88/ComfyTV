import { create } from '@/director3d/host/zustand'

import { annotated, type PromptGraph } from '@/director3d/host/api'
import { queuePrompt, waitForFiles } from '@/director3d/host/queue'
import { deliver } from '@/director3d/deliver'
import { vec, type SpaceSettings } from '@/director3d/model'

export const usePano3d = create<Record<string, { promptId: string; error: string }>>(() => ({}))

function pano3dGraph(panorama: string, tag: string): PromptGraph {
  return {
    m1: { class_type: 'LoadImage', inputs: { image: annotated(panorama) } },
    m2: { class_type: 'LoadMoGeModel', inputs: { model_name: 'moge_2_vitl_normal_fp16.safetensors' } },
    m3: {
      class_type: 'MoGePanoramaInference',
      inputs: { moge_model: ['m2', 0], image: ['m1', 0], resolution_level: 9, split_resolution: 512, merge_resolution: 1920, batch_size: 4, refine_steps: 3 },
    },
    m4: { class_type: 'MoGePointMapToMesh', inputs: { moge_geometry: ['m3', 0], batch_index: 0, decimation: 2, discontinuity_threshold: 0.04, texture: true } },
    m5: { class_type: 'SaveGLB', inputs: { mesh: ['m4', 0], filename_prefix: `comfytv/pano3d/${tag}` } },
  }
}

function meshSpace(url: string, panorama: string): SpaceSettings {
  return { kind: 'mesh', url, name: 'pano3d.glb', format: 'glb', shDegree: 0, position: vec(), rotation: vec(), scale: vec(1, 1, 1), groundSnap: true, sourcePanorama: panorama }
}

export function splatSpace(url: string, name: string): SpaceSettings {
  const format = name.split('.').pop()!.toLowerCase() as SpaceSettings['format']
  return { kind: 'splat', url, name, format, shDegree: 0, position: vec(), rotation: vec(180, 0, 0), scale: vec(1, 1, 1), groundSnap: true }
}

export async function panoramaTo3d(nodeId: string, panorama: string) {
  const set = (promptId: string, error = '') => usePano3d.setState({ [nodeId]: { promptId, error } })
  set('pending')
  try {
    const promptId = await queuePrompt(pano3dGraph(panorama, nodeId))
    set(promptId)
    const [url] = await waitForFiles(promptId, 'm5')
    deliver(nodeId, (c) => ({ ...c, environment: { ...c.environment, space: meshSpace(url, panorama) } }))
    set('')
  } catch (e) {
    set('', e instanceof Error ? e.message : String(e))
  }
}
