import { buildGround } from '@/director3d/three/groundField'

self.onmessage = (e: MessageEvent<Float32Array>) => {
  try {
    const field = buildGround(e.data)
    self.postMessage({ field }, { transfer: [field.heights.buffer, field.mask.buffer] })
  } catch (err) {
    self.postMessage({ error: err instanceof Error ? err.message : String(err) })
  }
}
