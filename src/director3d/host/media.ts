import { uploadFile } from './api'
import { mediaSrc } from '@/utils/mediaSrc'

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('could not read the image'))
    img.src = mediaSrc(src)
  })
}

export const isSvg = (src: string) => /\.svg$/i.test(new URL(src, location.origin).searchParams.get('filename') ?? '')

export async function imageDims(src: string): Promise<[number, number]> {
  const img = await loadImage(src)
  return [img.naturalWidth, img.naturalHeight]
}

export function openVideo(src: string, until: 'metadata' | 'data' = 'metadata'): Promise<HTMLVideoElement> {
  return new Promise((resolve, reject) => {
    const v = document.createElement('video')
    v.muted = true
    v.preload = until === 'data' ? 'auto' : 'metadata'
    v[until === 'data' ? 'onloadeddata' : 'onloadedmetadata'] = () => resolve(v)
    v.onerror = () => reject(new Error('could not read the video'))
    v.src = mediaSrc(src)
  })
}

export async function videoDims(src: string): Promise<[number, number, number]> {
  const v = await openVideo(src)
  return [v.videoWidth, v.videoHeight, v.duration]
}

export function seek(v: HTMLVideoElement, t: number): Promise<void> {
  return new Promise((resolve) => {
    v.onseeked = () => resolve()
    v.currentTime = Math.min(t, Math.max(0, v.duration - 0.05))
  })
}

export function canvasBlob(c: HTMLCanvasElement, type = 'image/png', quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('encode failed'))), type, quality))
}

export const uploadCanvas = async (c: HTMLCanvasElement, name: string) => uploadFile(await canvasBlob(c), name)
