import { useEventListener } from '@vueuse/core'
import { effectScope } from 'vue'

import { app } from '@/lib/comfyApp'
import { cancelMeasure, scheduleMeasure } from '@/v2/measureBatch'

type Point = { x: number; y: number }
type Direction = 'input' | 'output'
type Anchors = Record<Direction, Map<number, Point>>

export interface SlotAnchorStore {
  derivedSlotAnchorOf(rootGraphId: string, nodeId: unknown, index: number, direction: Direction): Point | undefined
  setDerivedSlotAnchors(rootGraphId: string, nodeId: unknown, anchors: unknown): void
}

interface Shell {
  node: any
  root: HTMLElement
  key: string | null
  anchors: Anchors | null
}

const HANDLE = '[data-part="socket-row"], [data-testid^="node-body-"] > div:first-child > div'
const SLOT_KEY = /-(in|out)-(\d+)$/

const shells = new Map<HTMLElement, Shell>()
const byKey = new Map<string, Shell>()
let lookup: Promise<unknown> | null = null

const keyOf = (rootGraphId: unknown, nodeId: unknown) => `${rootGraphId}:${nodeId}`

const isAnchorStore = (v: any): v is SlotAnchorStore =>
  !!v && typeof v === 'object'
  && typeof v.derivedSlotAnchorOf === 'function'
  && typeof v.setDerivedSlotAnchors === 'function'

async function findAnchorStore(): Promise<SlotAnchorStore | null> {
  const assets = new URL('assets/', document.baseURI).href
  for (const entry of performance.getEntriesByType('resource') as PerformanceResourceTiming[]) {
    if (entry.initiatorType !== 'script' || !entry.name.startsWith(assets) || !entry.name.endsWith('.js')) continue
    const mod = await import(/* @vite-ignore */ entry.name).catch(() => null)
    const store = Object.values(mod ?? {}).find(isAnchorStore)
    if (store) return store
  }
  return null
}

export function patchAnchorStore(store: SlotAnchorStore): void {
  const derived = store.derivedSlotAnchorOf.bind(store)
  const publish = store.setDerivedSlotAnchors.bind(store)
  store.derivedSlotAnchorOf = (rootGraphId, nodeId, index, direction) =>
    byKey.get(keyOf(rootGraphId, nodeId))?.anchors?.[direction].get(index)
    ?? derived(rootGraphId, nodeId, index, direction)
  store.setDerivedSlotAnchors = (rootGraphId, nodeId, anchors) => {
    publish(rootGraphId, nodeId, anchors)
    const shell = byKey.get(keyOf(rootGraphId, nodeId))
    if (shell) refreshSlotAnchors(shell.root)
  }
}

export function measureSlotAnchors(root: HTMLElement, titleHeight: number): Anchors | null {
  const box = root.getBoundingClientRect()
  if (!(box.width > 0) || !root.offsetWidth) return null
  const scale = box.width / root.offsetWidth
  const anchors: Anchors = { input: new Map(), output: new Map() }
  for (const dot of root.querySelectorAll<HTMLElement>('[data-slot-key]')) {
    const m = SLOT_KEY.exec(dot.getAttribute('data-slot-key') ?? '')
    if (!m || !dot.getClientRects().length) continue
    const target = dot.closest('[data-v2-open]') ? dot : dot.closest(HANDLE) ?? dot
    const r = target.getBoundingClientRect()
    if (!(r.width > 0)) continue
    anchors[m[1] === 'in' ? 'input' : 'output'].set(Number(m[2]), {
      x: (r.left + r.width / 2 - box.left) / scale,
      y: (r.top + r.height / 2 - box.top) / scale - titleHeight,
    })
  }
  return anchors
}

const samePoints = (a: Map<number, Point>, b: Map<number, Point>) =>
  a.size === b.size && [...a].every(([i, p]) => {
    const q = b.get(i)
    return !!q && Math.abs(q.x - p.x) < 0.25 && Math.abs(q.y - p.y) < 0.25
  })

const sameAnchors = (a: Anchors | null, b: Anchors) =>
  !!a && samePoints(a.input, b.input) && samePoints(a.output, b.output)

const redraw = () => (app as any).canvas?.setDirty?.(true, true)

function rekey(shell: Shell): void {
  const node = shell.node
  const key = node.graph ? keyOf(node.graph.rootGraph?.id, node.id) : null
  if (key === shell.key) return
  if (shell.key && byKey.get(shell.key) === shell) byKey.delete(shell.key)
  shell.key = key
  if (key) byKey.set(key, shell)
}

export function refreshSlotAnchors(root: HTMLElement): void {
  const shell = shells.get(root)
  if (!shell) return
  scheduleMeasure(shell, () => {
    if (!root.isConnected || shell.node.flags?.collapsed) return null
    const anchors = measureSlotAnchors(root, (window as any).LiteGraph.NODE_TITLE_HEIGHT)
    if (!anchors) return null
    return () => {
      rekey(shell)
      if (sameAnchors(shell.anchors, anchors)) return
      shell.anchors = anchors
      redraw()
    }
  })
}

export function trackSlotAnchors(node: object, root: HTMLElement): () => void {
  lookup ??= findAnchorStore().then((store) => store && patchAnchorStore(store))
  const shell: Shell = { node, root, key: null, anchors: null }
  shells.set(root, shell)
  const scope = effectScope(true)
  scope.run(() => {
    useEventListener(root, 'transitionend', (e: TransitionEvent) => {
      if (e.target instanceof Element && e.target.matches('.lg-slot')) refreshSlotAnchors(root)
    })
  })
  refreshSlotAnchors(root)
  return () => {
    scope.stop()
    cancelMeasure(shell)
    if (shells.get(root) === shell) shells.delete(root)
    if (shell.key && byKey.get(shell.key) === shell) byKey.delete(shell.key)
    redraw()
  }
}
