import { create } from '@/director3d/host/zustand'

import { t } from '@/director3d/host/i18n'
import { ask } from '@/director3d/host/llm'
import { deliver } from '@/director3d/deliver'
import { DEFAULT_JOINT_ANGLES, cloneAngles, vec, type SamSkinnedMesh } from '@/director3d/model'
import { boxesFor, detectPeople, reconstructBodies, withMeshes } from '@/director3d/sam'
import { useDirector } from '@/director3d/store'
import { applyImport, extractJson, parseScene, type ImportMode, type SceneImport } from '@/director3d/import/parse'
import { JSON_ONLY_SYSTEM, SCENE_ANALYSIS_PROMPT } from '@/director3d/import/prompt'

export type ImportSource = { kind: 'image'; url: string; charactersOnly: boolean } | { kind: 'json'; text: string }

export interface ImportState { busy: boolean; error: string; warning: string }

export const useSceneImport = create<Record<string, ImportState>>(() => ({}))

const IDLE: ImportState = { busy: false, error: '', warning: '' }

const setState = (nodeId: string, state: Partial<ImportState>) => useSceneImport.setState((s) => ({ [nodeId]: { ...IDLE, ...s[nodeId], ...state } }))

async function analyze(image: string): Promise<SceneImport> {
  for (let attempt = 0; ; attempt++) {
    const data = await ask(SCENE_ANALYSIS_PROMPT, JSON_ONLY_SYSTEM, [image]).then((text) => parseScene(extractJson(text))).catch((e) => { if (attempt) throw e; return null })
    if (data) return data
    if (attempt) throw new Error(t('d3i.noScene'))
  }
}

async function charactersOnly(image: string): Promise<[SceneImport, (SamSkinnedMesh | null)[]]> {
  const meshes = (await reconstructBodies(image, await detectPeople(image))).filter((m): m is SamSkinnedMesh => !!m)
  if (!meshes.length) throw new Error(t('d3i.noPeople'))
  const characters = meshes.map((_, i) => ({
    body: 'mannequin' as const, position: vec((i - (meshes.length - 1) / 2) * 1.5, 0, 0), rotation: vec(), scale: vec(1, 1, 1), jointAngles: cloneAngles(DEFAULT_JOINT_ANGLES),
  }))
  return [{ characters, props: [], cameras: [], groups: [] }, meshes]
}

async function withPoses(image: string, data: SceneImport): Promise<(SamSkinnedMesh | null)[]> {
  if (!data.characters.length) return []
  return reconstructBodies(image, await boxesFor(image, data.characters.map((c) => c.bbox)))
}

export async function importScene(nodeId: string, source: ImportSource, mode: ImportMode): Promise<boolean> {
  setState(nodeId, { busy: true, error: '', warning: '' })
  try {
    let data: SceneImport
    let meshes: (SamSkinnedMesh | null)[] = []
    if (source.kind === 'json') {
      const parsed = parseScene(extractJson(source.text))
      if (!parsed) throw new Error(t('d3i.jsonMissing'))
      data = parsed
    } else if (source.charactersOnly) {
      [data, meshes] = await charactersOnly(source.url)
    } else {
      data = await analyze(source.url)
      meshes = await withPoses(source.url, data).catch(() => {
        setState(nodeId, { warning: t('d3i.samFailed') })
        if (useDirector.getState().nodeId === nodeId) useDirector.getState().notify(t('d3i.samFailed'))
        return []
      })
    }
    deliver(nodeId, (c) => {
      const { composition, ids } = applyImport(c, data, mode)
      return withMeshes(composition, ids, meshes, data.cameras[0]?.position)
    })
    setState(nodeId, { busy: false })
    return true
  } catch (e) {
    setState(nodeId, { busy: false, error: e instanceof Error ? e.message : String(e) })
    return false
  }
}
