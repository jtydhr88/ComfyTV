import { describe, expect, it } from 'vitest'
import { customRef, ref } from 'vue'

import { useImageCrop, type Bounds } from './useImageCrop'

function image(w: number, h: number) {
  const img = document.createElement('img')
  Object.defineProperty(img, 'naturalWidth', { value: w, configurable: true })
  Object.defineProperty(img, 'naturalHeight', { value: h, configurable: true })
  return img
}

function setup(bounds: Bounds) {
  const imageEl = ref<HTMLImageElement | null>(image(1024, 1024))
  const url = ref<string | null>('a.png')
  const model = ref<Bounds>(bounds)
  const crop = useImageCrop({ imageEl, containerEl: ref(document.createElement('div')), sourceImageUrl: url, modelValue: model, lockedRatio: ref<number | null>(null) })
  crop.handleImageLoad()
  return { crop, imageEl, url, model }
}

describe('useImageCrop', () => {
  it('keeps the box when the image changes', () => {
    const { crop, url, model } = setup({ x: 100, y: 80, width: 653, height: 871 })
    url.value = 'b.png'
    crop.handleImageLoad()
    expect(model.value).toEqual({ x: 100, y: 80, width: 653, height: 871 })
  })

  it('fits the box into a smaller image at the locked ratio', () => {
    const { crop, imageEl, url, model } = setup({ x: 300, y: 100, width: 600, height: 800 })
    crop.selectedRatio.value = '3:4'
    imageEl.value = image(512, 512)
    url.value = 'b.png'
    crop.handleImageLoad()
    const b = model.value
    expect(b.height).toBe(512)
    expect(b.width).toBe(384)
    expect(b.x + b.width).toBeLessThanOrEqual(512)
    expect(b.y).toBe(0)
  })

  it('starts with a box at the locked ratio', () => {
    const { crop, url, model } = setup({ x: 0, y: 0, width: 0, height: 0 })
    crop.selectedRatio.value = '3:4'
    model.value = { x: 0, y: 0, width: 0, height: 0 }
    url.value = 'c.png'
    crop.handleImageLoad()
    expect(model.value.width / model.value.height).toBeCloseTo(3 / 4, 2)
  })

  it('resizes to a picked ratio when the ratio model updates later', () => {
    const pending: Array<number | null> = []
    const model = ref<Bounds>({ x: 0, y: 0, width: 400, height: 400 })
    const lockedRatio = customRef<number | null>(() => ({ get: () => null, set: (v) => { pending.push(v) } }))
    const crop = useImageCrop({ imageEl: ref(image(1024, 1024)), containerEl: ref(document.createElement('div')), sourceImageUrl: ref('a.png'), modelValue: model, lockedRatio })
    crop.handleImageLoad()
    crop.selectedRatio.value = '16:9'
    expect(pending).toEqual([16 / 9])
    expect(model.value.height).toBe(225)
  })
})
