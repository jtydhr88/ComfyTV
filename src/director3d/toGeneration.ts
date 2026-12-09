import { derive } from '@/director3d/host/reel'
import { sizeFor } from '@/director3d/host/reel'
import { freeNear } from '@/director3d/host/reel'
import { nodeById, useReel } from '@/director3d/host/reel'
import { AUTO_RATIO, VIDEO_DURATIONS } from '@/director3d/host/generation'
import { defaultSettings, fitGeneration } from '@/director3d/host/generation'
import { uploadFile } from '@/director3d/host/api'
import { t } from '@/director3d/host/i18n'
import { sendShotToCanvas, uploadShot } from '@/director3d/canvas'
import { DepthPass } from '@/director3d/depthPass'
import { outlineOf } from '@/director3d/outline'
import { isPrecise } from '@/director3d/precise'
import { toolPrompt } from '@/director3d/host/generation'
import { shotSize, type DirectorEngine } from '@/director3d/engine'
import { addChild, recordAnimation, shortSide } from '@/director3d/exportVideo'
import { mainCamera, type Camera, type Composition, type Screenshot } from '@/director3d/model'
import { motionSeconds } from '@/director3d/motionLength'
import { Playback } from '@/director3d/playback'

const CONTROL_SIDE = 480
const OUTLINE_GAP = 24

function sized(id: string, aspect: number): string {
  const [width, height] = sizeFor(aspect)
  const { nodes, edges, setGraph } = useReel.getState()
  setGraph(nodes.map((n) => (n.id === id ? { ...n, measured: { width, height } } : n)), edges)
  return id
}

async function renderFrom(sourceId: string, aspect: number): Promise<string> {
  const settings = { ...defaultSettings('image'), ratio: AUTO_RATIO }
  const source = nodeById(sourceId)!
  sized(sourceId, aspect)
  const precise = isPrecise()
  const prompt = precise ? toolPrompt('directorRender.precise', t('d3g.renderPromptPrecise')) : toolPrompt('directorRender', t('d3g.renderPrompt'))
  const outline = precise ? await uploadFile(await outlineOf(source.data.outputs![0]), `${source.data.name}-${t('d3g.outlineName')}.png`) : null
  const render = sized(derive(nodeById(sourceId)!, 'imageGen', { name: t('d3g.renderName'), prompt, settings, aspect }, false), aspect)
  if (!outline) return render
  const { addNode, link } = useReel.getState()
  const [w, h] = sizeFor(aspect)
  const sheet = sized(addNode('image', freeNear({ x: source.position.x, y: source.position.y + h + OUTLINE_GAP }, w, h, sourceId), { outputs: [outline], name: t('d3g.outlineName'), aspect }), aspect)
  link(sheet, render)
  fitGeneration(render, { image: 2 })
  return render
}

function videoFrom(sourceId: string, aspect: number, duration = VIDEO_DURATIONS[0]): string {
  const settings = { ...defaultSettings('video'), mode: 'image' as const, ratio: AUTO_RATIO, duration }
  return sized(derive(nodeById(sourceId)!, 'videoGen', { name: t('d3g.videoName'), prompt: t('d3g.videoPrompt'), settings, aspect }, false), aspect)
}

export async function shotToImage(nodeId: string, camera: Camera, shot: Screenshot, aspect: number): Promise<string | null> {
  const id = sendShotToCanvas(nodeId, camera, shot, aspect)
  return id && renderFrom(id, aspect)
}

export async function shotToVideo(nodeId: string, camera: Camera, shot: Screenshot, aspect: number): Promise<string | null> {
  const render = await shotToImage(nodeId, camera, shot, aspect)
  return render && videoFrom(render, aspect)
}

export interface MotionReference { depth: string; shot: string; render: string; video: string }

export async function motionReference(engine: DirectorEngine, nodeId: string, c: Composition, fps: number, onProgress?: (k: number) => void): Promise<MotionReference> {
  const director = nodeById(nodeId)!
  const aspect = c.aspectRatio ?? 16 / 9
  const seconds = motionSeconds(c.animation.duration)
  const cameraId = mainCamera(c)!.id
  const playback = Playback.of(engine)
  await engine.whenLoaded()
  playback.seek(0)
  const { width, height } = shotSize(aspect)
  const first = await uploadShot(await engine.shots.image(cameraId, width, height, 'none'),`${director.data.name}-${t('d3g.firstFrame')}`)
  const depth = new DepthPass(engine)
  try {
    const rec = await recordAnimation(engine, c, shortSide(aspect, CONTROL_SIDE), fps, onProgress, seconds, (id, w, h) => depth.render(id, w, h))
    const url = await uploadFile(rec.blob, `3d-director-depth-${Date.now()}.mp4`)
    const depthId = sized(addChild(nodeId, 'video', { outputs: [url], name: t('d3g.depthName', director.data.name), aspect, op: { type: 'motion', kind: 'depth', size: CONTROL_SIDE } }), aspect)
    const shot = sized(addChild(nodeId, 'image', { outputs: [first], name: t('d3g.firstFrameName', director.data.name), aspect }), aspect)
    const render = await renderFrom(shot, aspect)
    const video = videoFrom(render, aspect, seconds)
    useReel.getState().link(depthId, video)
    fitGeneration(video, { image: 1, video: 1 })
    return { depth: depthId, shot, render, video }
  } finally {
    depth.dispose()
  }
}
