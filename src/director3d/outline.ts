import { canvasBlob, loadImage } from '@/director3d/host/media'

const EDGE = 40

export function outlinePixels(gray: Uint8ClampedArray | number[], w: number, h: number): Uint8ClampedArray {
  const out = new Uint8ClampedArray(w * h)
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x
      const around = gray[i - w - 1] + gray[i - w] + gray[i - w + 1] + gray[i - 1] + gray[i + 1] + gray[i + w - 1] + gray[i + w] + gray[i + w + 1]
      out[i] = 8 * gray[i] - around > EDGE ? 255 : 0
    }
  }
  return out
}

export async function outlineOf(url: string): Promise<Blob> {
  const img = await loadImage(url)
  const c = document.createElement('canvas')
  ;[c.width, c.height] = [img.naturalWidth, img.naturalHeight]
  const ctx = c.getContext('2d')!
  ctx.drawImage(img, 0, 0)
  const pixels = ctx.getImageData(0, 0, c.width, c.height)
  const gray = new Uint8ClampedArray(c.width * c.height)
  for (let i = 0; i < gray.length; i++) gray[i] = 0.299 * pixels.data[4 * i] + 0.587 * pixels.data[4 * i + 1] + 0.114 * pixels.data[4 * i + 2]
  const edges = outlinePixels(gray, c.width, c.height)
  for (let i = 0; i < edges.length; i++) {
    pixels.data.fill(edges[i], 4 * i, 4 * i + 3)
    pixels.data[4 * i + 3] = 255
  }
  ctx.putImageData(pixels, 0, 0)
  return canvasBlob(c, 'image/png')
}
