import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'

import { app } from '@/lib/comfyApp'

import { bindClusterHoverIntent, installLinkDragHover } from './nodeDrag'

function card() {
  const root = document.createElement('div')
  root.setAttribute('data-node-id', '7')
  root.setAttribute('data-v2-shell', '')
  root.innerHTML = '<div data-testid="node-body-7"><div><div class="in"></div><div class="ml-auto out"></div></div>'
    + '<div data-testid="node-widgets"><div data-part="socket-row"><i class="dot"></i></div><div class="v2-card"></div></div></div>'
  document.body.appendChild(root)
  return {
    root,
    input: root.querySelector<HTMLElement>('.in')!,
    output: root.querySelector<HTMLElement>('.out')!,
    rows: root.querySelector<HTMLElement>('[data-testid="node-widgets"]')!,
    dot: root.querySelector<HTMLElement>('.dot')!,
    card: root.querySelector<HTMLElement>('.v2-card')!,
  }
}

describe('V2 slot clusters during a canvas link drag', () => {
  const canvas = (app as any).canvas
  let under: Element | null = null

  beforeEach(() => {
    document.elementFromPoint = () => under
    installLinkDragHover()
  })

  afterEach(() => {
    canvas.linkConnector = undefined
    document.dispatchEvent(new PointerEvent('pointermove'))
    document.body.innerHTML = ''
  })

  it('reveals the card and opens the cluster on the side the link is heading to', () => {
    const { root, input, output } = card()
    canvas.linkConnector = { isConnecting: true, state: { connectingTo: 'input' } }
    under = input
    document.dispatchEvent(new PointerEvent('pointermove'))
    expect(root.hasAttribute('data-v2-link-hover')).toBe(true)
    expect(input.hasAttribute('data-v2-open')).toBe(true)

    under = output
    document.dispatchEvent(new PointerEvent('pointermove'))
    expect(input.hasAttribute('data-v2-open')).toBe(false)
    expect(output.hasAttribute('data-v2-open')).toBe(false)

    canvas.linkConnector.state.connectingTo = 'output'
    document.dispatchEvent(new PointerEvent('pointermove'))
    expect(output.hasAttribute('data-v2-open')).toBe(true)
  })

  it('opens the socket-row list when an input-bound link hovers one of its rows', () => {
    const { root, rows, dot, card: body } = card()
    canvas.linkConnector = { isConnecting: true, state: { connectingTo: 'input' } }
    under = dot
    document.dispatchEvent(new PointerEvent('pointermove'))
    expect(root.hasAttribute('data-v2-link-hover')).toBe(true)
    expect(rows.hasAttribute('data-v2-open')).toBe(true)

    under = body
    document.dispatchEvent(new PointerEvent('pointermove'))
    expect(rows.hasAttribute('data-v2-open')).toBe(false)

    canvas.linkConnector.state.connectingTo = 'output'
    under = dot
    document.dispatchEvent(new PointerEvent('pointermove'))
    expect(rows.hasAttribute('data-v2-open')).toBe(false)
  })

  it('connects a canvas drag dropped on a slot outside the node box instead of leaving it to the search box', () => {
    const { input } = card()
    const surface = document.createElement('canvas')
    document.body.appendChild(surface)
    const node = { isPointInside: vi.fn(() => false) }
    const connector = { isConnecting: true, state: { connectingTo: 'input' }, dropOnNode: vi.fn(), reset: vi.fn() }
    Object.assign(canvas, {
      canvas: surface,
      linkConnector: connector,
      ds: { convertCanvasToOffset: (p: number[]) => p },
      graph: { getNodeById: vi.fn(() => node) },
    })
    under = input

    document.dispatchEvent(new PointerEvent('pointerup', { clientX: 5, clientY: 6 }))
    expect(connector.dropOnNode).not.toHaveBeenCalled()

    node.isPointInside.mockReturnValueOnce(true)
    surface.dispatchEvent(new PointerEvent('pointerup', { clientX: 5, clientY: 6, bubbles: true }))
    expect(connector.dropOnNode).not.toHaveBeenCalled()

    surface.dispatchEvent(new PointerEvent('pointerup', { clientX: 5, clientY: 6, bubbles: true }))
    expect(canvas.graph.getNodeById).toHaveBeenCalledWith('7')
    expect(connector.dropOnNode).toHaveBeenCalledWith(node, { canvasX: 5, canvasY: 6 })
    expect(connector.reset).toHaveBeenCalled()
  })

  it('clears everything once the drag ends', () => {
    const { root, input } = card()
    canvas.linkConnector = { isConnecting: true, state: { connectingTo: 'input' } }
    under = input
    document.dispatchEvent(new PointerEvent('pointermove'))
    document.dispatchEvent(new PointerEvent('pointerup'))
    expect(root.hasAttribute('data-v2-link-hover')).toBe(false)
    expect(input.hasAttribute('data-v2-open')).toBe(false)

    canvas.linkConnector.isConnecting = false
    document.dispatchEvent(new PointerEvent('pointermove'))
    expect(input.hasAttribute('data-v2-open')).toBe(false)
  })
})

describe('V2 socket-row hover intent', () => {
  afterEach(() => {
    vi.useRealTimers()
    document.body.innerHTML = ''
  })

  it('opens on a socket row and closes shortly after the pointer leaves the rows', () => {
    vi.useFakeTimers()
    const { root, rows, dot, card: body } = card()
    const scope = effectScope(true)
    bindClusterHoverIntent(root, scope)
    dot.dispatchEvent(new PointerEvent('pointerover', { bubbles: true }))
    expect(rows.hasAttribute('data-v2-open')).toBe(true)
    expect(rows.style.getPropertyValue('--v2-n')).toBe('1')
    expect(dot.parentElement!.style.getPropertyValue('--v2-i')).toBe('0')

    dot.dispatchEvent(new PointerEvent('pointerout', { bubbles: true, relatedTarget: dot.parentElement }))
    vi.advanceTimersByTime(300)
    expect(rows.hasAttribute('data-v2-open')).toBe(true)

    dot.dispatchEvent(new PointerEvent('pointerout', { bubbles: true, relatedTarget: body }))
    vi.advanceTimersByTime(300)
    expect(rows.hasAttribute('data-v2-open')).toBe(false)
    scope.stop()
  })
})
