import { uploadFile } from '@/director3d/host/api'
import { t } from '@/director3d/host/i18n'
import { sizeFor } from '@/director3d/host/reel'
import { besideSource } from '@/director3d/host/reel'
import { currentOutput, kindNode, nodeById, upstream, useReel, wiredStageInput, type NodeOf } from '@/director3d/host/reel'
import { shotSize, type DirectorEngine, type ShotSource } from '@/director3d/engine'
import { isSceneEmpty, normalizeComposition, type Camera, type Composition, type Screenshot } from '@/director3d/model'
import { starterComposition } from '@/director3d/ops'
import { sceneRevision } from '@/director3d/revision'

const GAP = 120

export const compositionOf = (node: NodeOf<'director3d'>): Composition => (node.data.composition
  ? normalizeComposition(node.data.composition, t('d3.cameraLabel', 1))
  : starterComposition(t('d3.cameraLabel', 1)))

export function connectedPanorama(nodeId: string): { url: string; nodeId: string } | null {
  const image = upstream(nodeId).find((n) => n.type === 'image' && currentOutput(n))
  return image ? { url: currentOutput(image)!, nodeId: image.id } : wiredStageInput(nodeId, 'panorama')
}

export function saveComposition(nodeId: string, composition: Composition) {
  useReel.getState().patch(nodeId, { composition })
}

export async function uploadShot(blob: Blob, name: string): Promise<string> {
  return uploadFile(blob, `${name.replace(/[\\/:*?"<>|\s]+/g, '_')}.jpg`)
}

export function sendShotToCanvas(nodeId: string, camera: Camera, shot: Screenshot, aspect: number): string | null {
  const director = nodeById(nodeId)
  if (!director) return null
  const [w, h] = sizeFor(aspect)
  const spot = besideSource(director, w, h)
  const { addNode, link, setGraph } = useReel.getState()
  const id = addNode('image', { x: spot.x, y: spot.y }, { outputs: [shot.imageUrl], aspect, name: `${director.data.name} ${camera.label}-${shot.label}` })
  link(nodeId, id)
  const { nodes, edges } = useReel.getState()
  setGraph(nodes.map((n) => (n.id === id ? { ...n, selected: false } : n)), edges)
  return id
}

export async function uploadPanorama(nodeId: string, file: File): Promise<void> {
  const director = nodeById(nodeId)
  if (!director) return
  const url = await uploadFile(file, file.name)
  const { addNode, link, setGraph } = useReel.getState()
  const [w] = sizeFor(2)
  const id = addNode('image', { x: director.position.x - w - GAP, y: director.position.y }, { outputs: [url], aspect: 2, name: file.name })
  const { nodes, edges } = useReel.getState()
  setGraph(nodes.map((n) => (n.id === id ? { ...n, selected: false } : n)), edges.filter((e) => e.target !== nodeId))
  link(id, nodeId)
  useReel.getState().patch(nodeId, { panorama: { url, source: 'local_upload', nodeId: id } })
}

export function unlinkPanorama(nodeId: string) {
  const source = connectedPanorama(nodeId)?.nodeId
  const { nodes, edges, setGraph, patch } = useReel.getState()
  if (source) setGraph(nodes, edges.filter((e) => e.target !== nodeId || e.source !== source))
  patch(nodeId, { panorama: undefined })
}

export function coverDue(nodeId: string, composition: Composition): boolean {
  const node = kindNode(nodeId, 'director3d')
  if (!node) return false
  if (isSceneEmpty(composition)) {
    if (node.data.cover) useReel.getState().patch(nodeId, { cover: undefined, coverRevision: undefined })
    return false
  }
  return node.data.coverRevision !== sceneRevision(composition) || !node.data.cover
}

const covered = new WeakSet<DirectorEngine>()

export function coverShot(engine: DirectorEngine, nodeId: string, composition: Composition, from: ShotSource): Promise<Blob> | null {
  if (covered.has(engine) || !coverDue(nodeId, composition)) return null
  covered.add(engine)
  const { width, height } = shotSize(composition.aspectRatio)
  return engine.whenLoaded().catch(() => undefined).then(() => engine.shots.image(from, width, height))
}

export async function saveCover(nodeId: string, composition: Composition, shot: Blob) {
  const revision = sceneRevision(composition)
  const cover = await uploadShot(shot, `${nodeById(nodeId)?.data.name ?? ''}-${revision}`)
  if (nodeById(nodeId)) useReel.getState().patch(nodeId, { cover, coverRevision: revision })
}
