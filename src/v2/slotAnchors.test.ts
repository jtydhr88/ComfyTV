import { afterEach, describe, expect, it, vi } from 'vitest'

import { measureSlotAnchors, patchAnchorStore, trackSlotAnchors, type SlotAnchorStore } from './slotAnchors'

function place(e: Element, x: number, y: number, w: number, h: number) {
  const rect = { left: x, top: y, width: w, height: h, x, y, right: x + w, bottom: y + h }
  e.getBoundingClientRect = () => rect as DOMRect
  e.getClientRects = () => (w > 0 ? [rect] : []) as unknown as DOMRectList
}

function shell(scale = 1) {
  const root = document.createElement('div')
  root.setAttribute('data-node-id', '4')
  root.innerHTML = '<div data-testid="node-body-4"><div data-part="node-slots">'
    + '<div class="in"><div class="lg-slot"><i data-slot-key="4-in-11"></i></div></div>'
    + '<div class="ml-auto out"><div class="lg-slot"><i data-slot-key="4-out-0"></i></div><div class="lg-slot"><i data-slot-key="4-out-1"></i></div></div>'
    + '</div><div data-testid="node-widgets"><div data-part="socket-row"><i data-slot-key="4-in-9"></i></div>'
    + '<div data-part="socket-row"><i data-slot-key="4-in-10"></i></div></div></div>'
  document.body.appendChild(root)
  Object.defineProperty(root, 'offsetWidth', { value: 400 })
  const q = (s: string) => root.querySelector(s)!
  const s = (v: number) => v * scale
  place(root, 100, 50, s(400), s(530))
  place(q('.in'), 100 + s(-11), 50 + s(139), s(22), s(22))
  place(q('.out'), 100 + s(389), 50 + s(139), s(22), s(22))
  place(q('[data-slot-key="4-in-11"]'), 0, 0, 4, 4)
  place(q('[data-slot-key="4-out-0"]'), 0, 0, 4, 4)
  place(q('[data-slot-key="4-out-1"]'), 0, 0, 4, 4)
  const rows = root.querySelectorAll('[data-part="socket-row"]')
  rows.forEach((row) => place(row, 100 + s(-11), 50 + s(165), s(22), s(22)))
  place(q('[data-slot-key="4-in-9"]'), 100 + s(-4), 50 + s(154), s(8), s(8))
  place(q('[data-slot-key="4-in-10"]'), 100 + s(-4), 50 + s(175), s(8), s(8))
  return root
}

describe('V2 slot anchors', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    document.body.innerHTML = ''
  })

  it('puts every closed slot on its own handle centre, relative to node.pos', () => {
    const a = measureSlotAnchors(shell(), 30)!
    expect(a.input.get(11)).toEqual({ x: 0, y: 120 })
    expect(a.input.get(9)).toEqual({ x: 0, y: 146 })
    expect(a.input.get(10)).toEqual({ x: 0, y: 146 })
    expect(a.output.get(0)).toEqual({ x: 400, y: 120 })
    expect(a.output.get(1)).toEqual({ x: 400, y: 120 })
  })

  it('fans an open list out to its dots, at any zoom', () => {
    const root = shell(0.5)
    root.querySelector('[data-testid="node-widgets"]')!.setAttribute('data-v2-open', '')
    const a = measureSlotAnchors(root, 30)!
    expect(a.input.get(9)).toEqual({ x: 0, y: 128 })
    expect(a.input.get(10)).toEqual({ x: 0, y: 149 })
    expect(a.input.get(11)).toEqual({ x: 0, y: 120 })
  })

  it('skips slots that are not rendered', () => {
    const root = shell()
    place(root.querySelector('[data-slot-key="4-in-11"]')!, 0, 0, 0, 0)
    expect(measureSlotAnchors(root, 30)!.input.has(11)).toBe(false)
  })

  it('answers for tracked shells and leaves every other node to the store', async () => {
    const own = { x: 1, y: 2 }
    const derived = vi.fn(() => own)
    const publish = vi.fn()
    const store: SlotAnchorStore = { derivedSlotAnchorOf: derived, setDerivedSlotAnchors: publish }
    patchAnchorStore(store)
    vi.stubGlobal('LiteGraph', { NODE_TITLE_HEIGHT: 30 })
    const root = shell()
    const node = { id: 4, graph: { rootGraph: { id: 'g' } }, flags: {} }
    const untrack = trackSlotAnchors(node, root)
    await new Promise((r) => requestAnimationFrame(r))
    await new Promise((r) => requestAnimationFrame(r))

    expect(store.derivedSlotAnchorOf('g', 4, 9, 'input')).toEqual({ x: 0, y: 146 })
    expect(store.derivedSlotAnchorOf('g', 4, 0, 'input')).toBe(own)
    expect(store.derivedSlotAnchorOf('g', 5, 9, 'input')).toBe(own)
    store.setDerivedSlotAnchors('g', 4, undefined)
    expect(publish).toHaveBeenCalledWith('g', 4, undefined)

    untrack()
    expect(store.derivedSlotAnchorOf('g', 4, 9, 'input')).toBe(own)
  })
})
