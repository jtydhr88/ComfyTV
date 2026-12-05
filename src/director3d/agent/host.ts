import { uploadFile } from '@/director3d/host/api'
import { t } from '@/director3d/host/i18n'
import { BASE } from '@/director3d/host/reel'
import { freeSpot } from '@/director3d/host/reel'
import { currentOutput, kindNode, nodeById, useReel } from '@/director3d/host/reel'
import { DirectorEngine, shotSize } from '@/director3d/engine'
import { ASPECT_RATIOS, addChild, recordAnimation, shortSide, videoToCanvas } from '@/director3d/exportVideo'
import { newCamera, newComposition, newId, normalizeComposition, type Camera, type Composition, type Vec3 } from '@/director3d/model'
import { Playback } from '@/director3d/playback'
import { useDirector } from '@/director3d/store'
import { sampleComposition } from '@/director3d/timeline'
import type { Media } from '@/director3d/agent/compile'
import { directorApply, type CaptureNode, type DirectorHost } from '@/director3d/agent/run'
import { DirectorError } from '@/director3d/agent/validate'

const editing = (nodeId: string) => {
  const s = useDirector.getState()
  return s.nodeId === nodeId && s.composition ? s : null
}

async function withEngine<T>(nodeId: string, c: Composition, work: (engine: DirectorEngine) => Promise<T>): Promise<T> {
  const open = editing(nodeId)?.engine
  if (open) {
    try {
      return await work(open)
    } finally {
      open.applyComposition(editing(nodeId)?.composition ?? c)
    }
  }
  const host = document.createElement('div')
  host.style.cssText = 'position:fixed;left:-10000px;top:0;width:960px;height:540px;pointer-events:none'
  document.body.appendChild(host)
  const engine = new DirectorEngine(host)
  Playback.of(engine)
  try {
    engine.applyComposition(c)
    await engine.whenLoaded()
    return await work(engine)
  } finally {
    engine.dispose()
    host.remove()
  }
}

const VIEW_4 = ['front', 'right', 'back', 'left']

function views(cam: Camera, n: number): { view: string; camera: Camera }[] {
  if (n === 1) return [{ view: 'current', camera: cam }]
  const r = Math.hypot(cam.position.x - cam.lookAt.x, cam.position.z - cam.lookAt.z)
  return Array.from({ length: n }, (_, i) => {
    const a = Math.PI / 2 - (2 * Math.PI * i) / n
    const position: Vec3 = { x: cam.lookAt.x + r * Math.cos(a), y: cam.position.y, z: cam.lookAt.z + r * Math.sin(a) }
    return { view: n === 4 ? VIEW_4[i] : `orbit_${String(i + 1).padStart(2, '0')}`, camera: { ...newCamera(cam.label, { position, lookAt: cam.lookAt, fov: cam.fov }), id: `agent-view-${i}` } }
  })
}

function viewportSpot() {
  const { x, y, zoom } = useReel.getState().viewport
  return freeSpot({ x: (innerWidth / 2 - x) / zoom - BASE / 2, y: (innerHeight / 2 - y) / zoom - BASE / 2 }, BASE, BASE)
}

function hostFor(target: string, created: (id: string) => void): DirectorHost {
  let nodeId = target
  const ensure = () => {
    if (!nodeId) created((nodeId = useReel.getState().addNode('director3d', viewportSpot(), { composition: newComposition(t('d3.cameraLabel', 1)) })))
    return nodeId
  }
  const read = () => editing(nodeId)?.composition ?? normalizeComposition(nodeId ? kindNode(nodeId, 'director3d')?.data.composition : undefined, t('d3.cameraLabel', 1))
  const write = (c: Composition) => {
    const editor = editing(ensure())
    if (editor) editor.commit(c)
    else useReel.getState().patch(nodeId, { composition: c })
  }
  const name = () => nodeById(ensure())!.data.name
  return {
    composition: read,
    commit: write,
    media: (id): Media | null => {
      const node = nodeById(id)
      const url = node && currentOutput(node)
      return node && url && (node.type === 'image' || node.type === 'video') ? { mediaType: node.type, url } : null
    },
    capture: (plan, warn) => {
      const c = read()
      const sampled = sampleComposition(c, 0)
      const cam = sampled.cameras.find((e) => e.id === plan.cameraId)!
      const ar = ASPECT_RATIOS[plan.aspectRatio]
      const { width, height } = shotSize(ar)
      return withEngine(ensure(), c, async (engine) => {
        const nodes: CaptureNode[] = []
        Playback.of(engine).seek(0)
        for (const { view, camera } of views(cam, plan.views === 'current' ? 1 : Number(plan.views))) {
          if (camera !== cam) engine.applyComposition({ ...c, cameras: [...c.cameras, camera] })
          const blob = await engine.shots.image(camera.id, width, height)
          const url = await uploadFile(blob, `${cam.label}.jpg`).catch(() => null)
          if (!url) {
            warn(t('d3t.captureFailed', view))
            continue
          }
          const now = read()
          const shots = now.cameras.find((e) => e.id === cam.id)!.screenshots
          const label = `shot-${String(shots.length + 1).padStart(2, '0')}`
          write({
            ...now,
            cameras: now.cameras.map((e) => (e.id === cam.id
              ? {
                  ...e,
                  screenshots: [...shots, {
                    id: `shot-${newId()}`,
                    label,
                    imageUrl: url,
                    createdAt: Date.now(),
                    cameraId: cam.id,
                    hasPanorama: !!now.environment.panoramaUrl,
                    panoramaSource: now.environment.panoramaUrl ? 'canvas_connection' : 'none',
                  }],
                }
              : e)),
          })
          const id = addChild(ensure(), 'image', { outputs: [url], name: `${name()} ${cam.label}-${label}`, aspect: ar })
          nodes.push({ node_key: id, url, view, camera: cam.label })
        }
        if (!nodes.length) throw new DirectorError('output_failed', 'All captured views failed to upload.', plan.commandIndex)
        return nodes
      })
    },
    record: (plan) => {
      const c = read()
      const size = shortSide(ASPECT_RATIOS[plan.aspectRatio], plan.resolution === '1080p' ? 1080 : 720)
      return withEngine(ensure(), c, async (engine) => {
        const rec = await recordAnimation(engine, c, size, 30)
        const { id, url } = await videoToCanvas(ensure(), rec)
        const review = await Promise.all(rec.reviewFrames.map((b, i) => uploadFile(b, `${name()}-review-${i + 1}.jpg`)))
        return { node_key: id, url, duration_sec: rec.duration, review_frames: review }
      })
    },
  }
}

export async function applyDirector({ base_revision, commands, target_node }: Record<string, unknown>) {
  const args = { base_revision, commands, target_node }
  let nodeId = typeof args.target_node === 'string' ? args.target_node : ''
  if (nodeId && nodeById(nodeId)?.type !== 'director3d') throw new Error(`no director node ${JSON.stringify(nodeId)}; call get_canvas for ids`)
  const result = await directorApply(args, hostFor(nodeId, (id) => { nodeId = id }))
  return nodeId ? { target_node: nodeId, ...result } : result
}
