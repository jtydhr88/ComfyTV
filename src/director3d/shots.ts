import { t } from '@/director3d/host/i18n'
import { nodeById } from '@/director3d/host/reel'
import { sendShotToCanvas, uploadShot } from '@/director3d/canvas'
import { cameraPose, type ScenePose } from '@/director3d/cameraPose'
import { cameraFromView, commit, shown } from '@/director3d/edit'
import { shotSize } from '@/director3d/engine'
import { shotFov } from '@/director3d/framing'
import { newId, type Camera, type Screenshot } from '@/director3d/model'
import { addCamera, updateEntity } from '@/director3d/ops'
import { scene, useDirector } from '@/director3d/store'

export async function captureShot(cameraId: string | null): Promise<void> {
  const { engine, nodeId, notify, uploading } = useDirector.getState()
  if (!engine || !nodeId || uploading) return
  const c = scene()
  const view = cameraId ? null : cameraFromView()
  const [draft, id] = view ? addCamera(c, view) : [c, cameraId!]
  const cam = draft.cameras.find((e) => e.id === id)
  if (!cam) return
  const label = `shot-${String(cam.screenshots.length + 1).padStart(2, '0')}`
  const { width, height } = shotSize(c.aspectRatio)
  const canvas = engine.canvas
  const seen = shown().cameras.find((e) => e.id === id) ?? cam
  const pose = cameraPose(shown(), seen)
  const from: ScenePose = {
    position: { x: pose.position.x, y: pose.position.y, z: pose.position.z },
    quaternion: pose.quaternion.toArray() as [number, number, number, number],
    fov: shotFov(seen.fov, c.aspectRatio, canvas.clientWidth, canvas.clientHeight),
  }
  useDirector.setState({ uploading: true })
  let imageUrl: string
  try {
    const blob = await engine.shots.image(from, width, height)
    notify(t('d3.uploading'))
    imageUrl = await uploadShot(blob, `${nodeById(nodeId)?.data.name ?? ''}-${cam.label}-${label}`)
  } catch (e) {
    notify(t('d3.uploadFailed', e instanceof Error ? e.message : String(e)))
    return
  } finally {
    useDirector.setState({ uploading: false })
  }
  if (useDirector.getState().nodeId !== nodeId) return
  const shot: Screenshot = {
    id: `shot-${newId()}`,
    label,
    imageUrl,
    createdAt: Date.now(),
    cameraId: id,
    hasPanorama: !!c.environment.panoramaUrl,
    panoramaSource: c.environment.panoramaUrl ? 'canvas_connection' : 'none',
  }
  const latest = scene()
  if (cameraId) {
    const current = latest.cameras.find((e) => e.id === id)
    if (!current) return
    commit(updateEntity<Camera>(latest, { kind: 'camera', id }, { screenshots: [...current.screenshots, shot] }))
  } else {
    commit({ ...latest, cameras: [...latest.cameras, { ...cam, screenshots: [shot] }] })
    useDirector.getState().select([id])
    useDirector.setState({ view: 'camera', activeCamera: id })
  }
  notify(t('d3.shotTaken'))
}

export function sendShots(cameraId: string, shots: Screenshot[]) {
  const { nodeId, notify } = useDirector.getState()
  const c = scene()
  const cam = c.cameras.find((e) => e.id === cameraId)
  if (!nodeId || !cam) return
  const { width, height } = shotSize(c.aspectRatio)
  for (const shot of shots) sendShotToCanvas(nodeId, cam, shot, width / height)
  notify(t('d3.sentToCanvas'))
}
