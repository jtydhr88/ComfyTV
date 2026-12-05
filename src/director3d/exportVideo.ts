import { uploadFile } from '@/director3d/host/api'
import { t } from '@/director3d/host/i18n'
import { sizeFor } from '@/director3d/host/reel'
import { besideSource } from '@/director3d/host/reel'
import { canvasBlob } from '@/director3d/host/media'
import { snap } from '@/director3d/host/snap'
import { feedsDownstream, useReel, type NodePatch } from '@/director3d/host/reel'
import { frameCount, recordCanvas } from '@/director3d/three/record'
import type { DirectorEngine } from '@/director3d/engine'
import { MAX_DURATION, mainCamera, type Composition } from '@/director3d/model'
import { Playback } from '@/director3d/playback'

export const ASPECT_RATIOS: Record<string, number> = { '1:1': 1, '3:4': 3 / 4, '4:3': 4 / 3, '9:16': 9 / 16, '16:9': 16 / 9, '21:9': 21 / 9 }

export const EXPORT_SIDES = [480, 720, 1080]

export function exportSize(aspect: number | null, side: number | null = null): { width: number; height: number } {
  const ar = aspect ?? 16 / 9
  if (side) return shortSide(ar, side)
  if (Math.abs(ar - 16 / 9) < 1e-3) return { width: 1280, height: 720 }
  if (Math.abs(ar - 9 / 16) < 1e-3) return { width: 720, height: 1280 }
  if (Math.abs(ar - 1) < 1e-3) return { width: 1080, height: 1080 }
  if (Math.abs(ar - 4 / 3) < 1e-3) return { width: 1440, height: 1080 }
  return shortSide(ar, 720)
}

export const shortSide = (ar: number, side: number) => (ar >= 1 ? { width: snap(side * ar, 2), height: side } : { width: side, height: snap(side / ar, 2) })

export class ExportError extends Error {}

const VIDEO_SLOT = 1

async function stage<T>(key: string, work: () => Promise<T> | T): Promise<T> {
  try {
    return await work()
  } catch {
    throw new ExportError(t(key))
  }
}

export interface Recording { blob: Blob; duration: number; width: number; height: number; reviewFrames: Blob[] }

export async function recordAnimation(
  engine: DirectorEngine,
  c: Composition,
  size: { width: number; height: number },
  fps: number,
  onProgress?: (k: number) => void,
  length = c.animation.duration,
  pass: (cameraId: string, width: number, height: number) => HTMLCanvasElement = (id, w, h) => engine.shots.render(id, w, h, 'film'),
): Promise<Recording> {
  const playback = Playback.of(engine)
  engine.applyComposition(c)
  await engine.whenLoaded()
  const duration = Math.min(length, c.animation.duration, MAX_DURATION)
  const cameraId = mainCamera(c)!.id
  const total = frameCount(duration, fps)
  const review = new Set([0, Math.floor((total - 1) / 2), total - 1])
  const reviewFrames: Promise<Blob>[] = []
  try {
    const blob = await recordCanvas({
      ...size, fps, duration,
      render: async (t) => {
        playback.seek(t)
        await engine.shots.prepare(cameraId, size.width, size.height)
        return pass(cameraId, size.width, size.height)
      },
      onFrame: (i, n, canvas) => {
        onProgress?.((i + 1) / n)
        if (review.has(i)) reviewFrames.push(canvasBlob(canvas, 'image/jpeg', 0.82))
      },
    }).catch(() => {
      throw new ExportError(t('d3t.recordFailed'))
    })
    return { blob, duration, ...size, reviewFrames: await Promise.all(reviewFrames) }
  } finally {
    engine.applyComposition(c)
  }
}

export function addChild(directorId: string, kind: 'image' | 'video', data: NodePatch): string {
  const { addNode, link } = useReel.getState()
  const director = useReel.getState().nodes.find((n) => n.id === directorId)!
  const id = addNode(kind, besideSource(director, ...sizeFor(data.aspect ?? 16 / 9)), data)
  link(directorId, id)
  return id
}

export async function videoToCanvas(directorId: string, rec: Recording) {
  const director = useReel.getState().nodes.find((n) => n.id === directorId)!
  const url = await stage('d3t.uploadFailed', () => uploadFile(rec.blob, `3d-director-animation-${Date.now()}.mp4`))
  useReel.getState().patch(directorId, { video: url })
  if (feedsDownstream(directorId, VIDEO_SLOT)) return { id: directorId, url }
  const id = await stage('d3t.nodeFailed', () => addChild(directorId, 'video', { outputs: [url], name: t('d3t.exportNode', director.data.name), aspect: rec.width / rec.height }))
  return { id, url }
}
