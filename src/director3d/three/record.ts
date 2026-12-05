import { api, call, send } from '@/director3d/host/api'
import { canvasBlob } from '@/director3d/host/media'
import { muxMp4, type Bytes, type Sample } from '@/director3d/three/mp4'

export interface RecordOptions {
  width: number
  height: number
  fps: number
  duration: number
  render: (time: number) => CanvasImageSource | Promise<CanvasImageSource>
  onFrame?: (index: number, total: number, canvas: HTMLCanvasElement) => void
}

const LEVELS = [
  [99, 64e3, 10], [396, 192e3, 11], [396, 384e3, 12], [396, 768e3, 13], [396, 2e6, 20], [792, 4e6, 21], [1620, 4e6, 22], [1620, 1e7, 30],
  [3600, 1.4e7, 31], [5120, 2e7, 32], [8192, 2e7, 40], [8192, 5e7, 41], [8704, 5e7, 42], [22080, 1.35e8, 50], [36864, 2.4e8, 51], [36864, 2.4e8, 52],
]

export function encoderConfig(width: number, height: number, fps: number): VideoEncoderConfig {
  const bitrate = Math.ceil((3e6 * ((width * height) / (1920 * 1080)) ** 0.95 * 2) / 1000) * 1000
  const blocks = Math.ceil(width / 16) * Math.ceil(height / 16)
  const level = (LEVELS.find(([most, rate]) => blocks <= most && bitrate <= rate) ?? LEVELS.at(-1)!)[2]
  return { codec: `avc1.6400${level.toString(16).padStart(2, '0')}`, width, height, framerate: fps, bitrate, avc: { format: 'avc' } }
}

async function localConfig(width: number, height: number, fps: number): Promise<VideoEncoderConfig | null> {
  if (typeof VideoEncoder === 'undefined') return null
  const config = encoderConfig(width, height, fps)
  const { supported } = await VideoEncoder.isConfigSupported(config).catch(() => ({ supported: false }))
  return supported ? config : null
}

export const frameCount = (duration: number, fps: number) => Math.max(1, Math.ceil(duration * fps))

async function eachFrame({ width, height, fps, duration, render, onFrame }: RecordOptions, take: (canvas: HTMLCanvasElement, index: number) => void | Promise<void>): Promise<number> {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  const total = frameCount(duration, fps)
  for (let i = 0; i < total; i++) {
    const source = await render(i / fps)
    ctx.fillStyle = '#060608'
    ctx.fillRect(0, 0, width, height)
    ctx.drawImage(source, 0, 0, width, height)
    await take(canvas, i)
    onFrame?.(i, total, canvas)
  }
  return total
}

async function encodeHere(options: RecordOptions, config: VideoEncoderConfig): Promise<Blob> {
  const { width, height, fps } = options
  const samples: Sample[] = []
  let avcc: Bytes | null = null
  let failure = null as DOMException | null
  const encoder = new VideoEncoder({
    output: (chunk, meta) => {
      const data = new Uint8Array(chunk.byteLength)
      chunk.copyTo(data)
      samples.push({ data, key: chunk.type === 'key' })
      const description = meta?.decoderConfig?.description
      if (description && !avcc) avcc = (ArrayBuffer.isView(description) ? new Uint8Array(description.buffer, description.byteOffset, description.byteLength) : new Uint8Array(description)).slice()
    },
    error: (e) => { failure = e },
  })
  encoder.configure(config)
  const step = 1e6 / fps
  let total = 0
  try {
    total = await eachFrame(options, async (canvas, i) => {
      if (failure) throw failure
      const frame = new VideoFrame(canvas, { timestamp: Math.round(i * step), duration: Math.round(step) })
      encoder.encode(frame, { keyFrame: i % (fps * 2) === 0 })
      frame.close()
      while (encoder.encodeQueueSize > 4) await new Promise((r) => encoder.addEventListener('dequeue', r, { once: true }))
    })
    await encoder.flush()
  } finally {
    if (encoder.state !== 'closed') encoder.close()
  }
  if (failure) throw failure
  if (!avcc || samples.length !== total) throw new Error('mp4_encode_failed')
  return muxMp4(samples, avcc, width, height, fps)
}

async function encodeOnServer(options: RecordOptions): Promise<Blob> {
  const { width, height, fps } = options
  const { id } = (await call<{ id: string }>('/comfytv/director3d/encode', send('POST', { width, height, fps, bitrate: encoderConfig(width, height, fps).bitrate })))!
  try {
    await eachFrame(options, async (canvas) => {
      const res = await api(`/comfytv/director3d/encode/${id}/frame`, { method: 'POST', body: await canvasBlob(canvas, 'image/jpeg', 0.95) })
      if (!res.ok) throw new Error('mp4_encode_failed')
    })
    const res = await api(`/comfytv/director3d/encode/${id}/finish`, { method: 'POST' })
    if (!res.ok) throw new Error('mp4_encode_failed')
    return new Blob([await res.arrayBuffer()], { type: 'video/mp4' })
  } catch (e) {
    void api(`/comfytv/director3d/encode/${id}`, { method: 'DELETE' }).catch(() => {})
    throw e
  }
}

export async function recordCanvas(options: RecordOptions): Promise<Blob> {
  const config = await localConfig(options.width, options.height, options.fps)
  return config ? encodeHere(options, config) : encodeOnServer(options)
}
