import { uploadFile } from '@/director3d/host/api'
import { t } from '@/director3d/host/i18n'
import { ask } from '@/director3d/host/llm'
import { fill } from '@/director3d/host/prompt'
import cameraMove from '@/director3d/prompts/camera-move.md?raw'
import { extractJson } from '@/director3d/import/parse'
import { JSON_ONLY_SYSTEM } from '@/director3d/import/prompt'
import { mainCamera, type CameraKey, type CameraTrack, type Composition, type Interpolation, type Vec3 } from '@/director3d/model'
import { sceneRevision, summarizeScene } from '@/director3d/revision'
import { scene, useDirector } from '@/director3d/store'
import { ensureTrack, replaceTrack } from '@/director3d/trackEdit'
import { upsertKey } from '@/director3d/timeline'

export const RULES = fill(cameraMove)

const vec = (v: unknown): Vec3 | null => (Array.isArray(v) && v.length === 3 && v.every((n) => typeof n === 'number' && Number.isFinite(n)) ? { x: v[0], y: v[1], z: v[2] } : null)
const r3 = (n: number) => Math.round(n * 1000) / 1000
const rv = (v: Vec3): Vec3 => ({ x: r3(v.x), y: r3(Math.max(0.3, v.y)), z: r3(v.z) })

function sceneData(c: Composition) {
  const cam = mainCamera(c)!
  return {
    ...summarizeScene(c),
    target_camera: { id: cam.id, label: cam.label, position: [cam.position.x, cam.position.y, cam.position.z], look_at: [cam.lookAt.x, cam.lookAt.y, cam.lookAt.z], fov: cam.fov },
    character_positions_m: c.characters.map((ch) => ({ id: ch.id, label: ch.label, position: [ch.position.x, ch.position.y, ch.position.z], facing_deg: ch.rotation.y })),
    duration_sec: c.animation.duration,
  }
}

function parseKeys(text: string, duration: number): { keys: CameraKey[]; interpolation: Interpolation } {
  const raw = extractJson(text) as { interpolation?: string; keyframes?: { t?: number; position?: unknown; look_at?: unknown; fov?: number }[] } | null
  const keys = (raw?.keyframes ?? []).flatMap((k): CameraKey[] => {
    const position = vec(k.position)
    const lookAt = vec(k.look_at)
    if (!position || !lookAt || typeof k.t !== 'number') return []
    return [{ time: r3(Math.min(duration, Math.max(0, k.t))), position: rv(position), lookAt: { x: r3(lookAt.x), y: r3(lookAt.y), z: r3(lookAt.z) }, fov: r3(Math.min(80, Math.max(20, k.fov ?? 50))) }]
  })
  if (keys.length < 2) throw new Error(t('d3m.ai.failed'))
  return { keys, interpolation: raw?.interpolation === 'linear' ? 'linear' : 'catmullRom' }
}

export async function aiCameraMove(prompt: string, cameraName: string) {
  const { engine, commit } = useDirector.getState()
  const before = scene()
  const revision = sceneRevision(before)
  const shot = await engine!.shots.image('__editor__', 1024, 576)
  const url = await uploadFile(shot, `director-ai-camera-${Date.now()}.jpg`)
  const text = `${prompt}\n\n场景数据：\n${JSON.stringify(sceneData(before))}`
  const { keys, interpolation } = parseKeys(await ask(`${RULES}\n\n运镜描述：${text}`, JSON_ONLY_SYSTEM, [url]), before.animation.duration)
  const current = scene()
  if (sceneRevision(current) !== revision) throw new Error(t('d3m.ai.sceneChanged'))
  const [base, { track }] = ensureTrack(current, mainCamera(current)!.id, cameraName)!
  let keyframes: CameraKey[] = []
  for (const k of keys) keyframes = upsertKey(keyframes, k)
  const next: CameraTrack = { ...(track as CameraTrack), keyframes, interpolation, motionPathId: undefined, motionPath: undefined }
  commit(replaceTrack(base, 'camera', next))
}
