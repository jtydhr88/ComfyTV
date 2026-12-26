import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'

const TITLE = 30
const observers: Array<() => void> = []

vi.mock('@vueuse/core', async (original) => ({
  ...(await original<object>()),
  useResizeObserver: (_: unknown, run: () => void) => { observers.push(run) }
}))

import { bindCardHeight } from './shellCommon'

function size(el: HTMLElement, height: () => number) {
  Object.defineProperty(el, 'offsetHeight', { get: height })
}

function build(form: number, media?: { width: number; height: number }) {
  const root = document.createElement('div')
  root.dataset.nodeId = '1'
  const card = document.createElement('div')
  const flexible = document.createElement('div')
  root.append(card)
  card.append(flexible)
  document.body.append(root)
  const layout = { form }
  const node: any = {
    size: [400, 480],
    setSize(next: [number, number]) {
      node.size = next
      root.style.minHeight = `${next[1] + TITLE}px`
    }
  }
  node.setSize(node.size)
  const picture = () => Math.max(0, node.size[1] + TITLE - layout.form)
  size(flexible, picture)
  size(card, () => picture() + layout.form)
  size(root, () => picture() + layout.form)
  Object.defineProperty(flexible, 'clientWidth', { value: 400 })
  if (media) {
    const img = document.createElement('img')
    Object.defineProperty(img, 'naturalWidth', { value: media.width })
    Object.defineProperty(img, 'naturalHeight', { value: media.height })
    flexible.append(img)
  }
  const scope = effectScope()
  bindCardHeight(node, { scope, card, flexible, min: 170 })
  const resized = () => observers.forEach((run) => run())
  return { node, layout, picture, resized }
}

describe('the height of a card with a long form', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    observers.length = 0
  })
  afterEach(() => { document.body.innerHTML = '' })

  it('leaves room for the picture when the form is taller than the new card', async () => {
    const { node, picture, resized } = build(1200)
    resized()
    await node.__comfytvFitMedia(1920, 1080)
    expect(picture()).toBe(225)
  })

  it('grows with the form afterwards', async () => {
    const { node, layout, picture, resized } = build(1200)
    resized()
    await node.__comfytvFitMedia(1920, 1080)
    layout.form = 1500
    resized()
    expect(picture()).toBe(225)
  })

  it('gives a saved card that lost its picture the picture back', () => {
    const { picture, resized } = build(1200, { width: 1080, height: 1080 })
    resized()
    expect(picture()).toBe(400)
  })
})
