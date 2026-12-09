import { useTimeoutFn } from '@vueuse/core'

import { app, type LGraphNode } from '@/lib/comfyApp'
import { useStageStore } from '@/stores/stageStore'

import type { Composition, DirectorPanorama } from '../model'
import { seedGeneration } from './generation'
import { t } from './i18n'
import { syncDirectorOutputs } from './outputs'

export type Kind = 'image' | 'video' | 'director3d' | 'imageGen' | 'videoGen'

export const DIRECTOR_TYPE = 'ComfyTV.Director3DStage'

const TYPES: Record<Kind, string> = {
  image: 'ComfyTV.ImageLoaderStage',
  video: 'ComfyTV.VideoLoaderStage',
  director3d: DIRECTOR_TYPE,
  imageGen: 'ComfyTV.ImageEditStage',
  videoGen: 'ComfyTV.VideoStage',
}
const FILE_WIDGET: Partial<Record<Kind, string>> = { image: 'image', video: 'video' }
const STORE = 'director3d'

export const BASE = 360
const GAP = 80
const LINK_TRIES = 10
const LINK_WAIT_MS = 50

export interface NodeData {
  name: string
  outputs?: string[]
  aspect?: number
  prompt?: string
  settings?: Record<string, unknown>
  op?: Record<string, unknown>
  composition?: Composition
  cover?: string
  coverRevision?: string
  video?: string
  panorama?: DirectorPanorama
}

export type NodePatch = Partial<NodeData>

export interface ReelNode<K extends Kind = Kind> {
  id: string
  type: K
  position: { x: number; y: number }
  selected?: boolean
  data: NodeData
}

export type NodeOf<K extends Kind> = ReelNode<K>

export interface ReelEdge { source: string; target: string }

type AnyNode = LGraphNode & {
  properties: Record<string, unknown>
  widgets?: { name: string; value: unknown; callback?: (v: unknown) => void }[]
  inputs?: { name?: string; link: number | null; type?: unknown }[]
  outputs?: { links: number[] | null; type?: unknown }[]
  connect: (slot: number, target: LGraphNode, targetSlot: number) => unknown
  disconnectInput: (slot: number) => unknown
}

const graph = () => app.graph as unknown as {
  _nodes: AnyNode[]
  links: Map<number, { origin_id: number | string; target_id: number | string }> | Record<string, { origin_id: number | string; target_id: number | string }>
  getNodeById: (id: number | string) => AnyNode | null
  add: (node: LGraphNode) => void
  setDirtyCanvas: (fg: boolean, bg: boolean) => void
}

const kindOf = (node: AnyNode): Kind | null => (Object.keys(TYPES) as Kind[]).find((k) => TYPES[k] === node.type) ?? null

function fileUrl(value: unknown): string | undefined {
  const name = String(value ?? '')
  if (!name) return undefined
  const at = name.lastIndexOf('/')
  return `/view?${new URLSearchParams({ filename: name.slice(at + 1), subfolder: at < 0 ? '' : name.slice(0, at), type: 'input' })}`
}

function fileName(url: string): string {
  const q = new URL(url, location.origin).searchParams
  const sub = q.get('subfolder')
  return `${sub ? `${sub}/` : ''}${q.get('filename') ?? ''}`
}

const listeners = new Set<() => void>()

function changed() {
  graph().setDirtyCanvas(true, true)
  for (const l of [...listeners]) l()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

const widgetOf = (node: AnyNode, kind: Kind) => node.widgets?.find((w) => w.name === FILE_WIDGET[kind])

function read(node: AnyNode): ReelNode | null {
  const kind = kindOf(node)
  if (!kind) return null
  const stored = (node.properties[STORE] ?? {}) as NodePatch
  const url = FILE_WIDGET[kind] ? fileUrl(widgetOf(node, kind)?.value) : undefined
  return {
    id: String(node.id),
    type: kind,
    position: { x: node.pos[0], y: node.pos[1] },
    data: { ...stored, name: node.title ?? '', outputs: url ? [url] : stored.outputs },
  }
}

function write(node: AnyNode, kind: Kind, data: NodePatch) {
  const { name, outputs, ...rest } = data
  if (name !== undefined) node.title = name
  const widget = widgetOf(node, kind)
  if (widget && outputs?.[0]) {
    widget.value = fileName(outputs[0])
    widget.callback?.(widget.value)
  }
  const cover = kind === 'director3d' && 'cover' in data ? node.widgets?.find((w) => w.name === 'cover') : undefined
  if (cover) cover.value = data.cover ?? ''
  const video = kind === 'director3d' && 'video' in data ? node.widgets?.find((w) => w.name === 'video') : undefined
  if (video) video.value = data.video ?? ''
  if (cover || video) syncDirectorOutputs(node)
  if (kind === 'imageGen' || kind === 'videoGen') seedGeneration(node, data)
  node.properties[STORE] = { ...(node.properties[STORE] as NodePatch | undefined), ...rest, ...(widget ? {} : outputs ? { outputs } : {}) }
}

const allNodes = (): ReelNode[] => graph()._nodes.map(read).filter((n): n is ReelNode => !!n)

function allEdges(): ReelEdge[] {
  const links = graph().links
  const rows = links instanceof Map ? [...links.values()] : Object.values(links)
  return rows.filter(Boolean).map((l) => ({ source: String(l.origin_id), target: String(l.target_id) }))
}

function nextName(kind: Kind): string {
  const base = t(`d3.node.${kind}`)
  const used = new Set(allNodes().filter((n) => n.type === kind).map((n) => n.data.name))
  let i = 1
  while (used.has(`${base} ${i}`)) i++
  return `${base} ${i}`
}

function addNode(kind: Kind, position: { x: number; y: number }, data: NodePatch = {}): string {
  const node = (window as unknown as { LiteGraph: { createNode: (type: string) => LGraphNode } }).LiteGraph.createNode(TYPES[kind]) as AnyNode
  node.pos = [position.x, position.y]
  graph().add(node)
  write(node, kind, { name: nextName(kind), ...data })
  changed()
  return String(node.id)
}

const accepts = (input: unknown, output: string) => input === '*' || String(input ?? '').split(',').includes(output)

function connect(from: AnyNode, to: AnyNode, tries: number) {
  const type = String(from.outputs?.[0]?.type ?? '')
  const fitting = (to.inputs ?? []).map((input, slot) => ({ input, slot })).filter(({ input }) => accepts(input.type, type))
  const free = fitting.find(({ input }) => input.link == null)
  if (free) {
    from.connect(0, to, free.slot)
    return changed()
  }
  if (fitting.length && tries > 0) useTimeoutFn(() => connect(from, to, tries - 1), LINK_WAIT_MS)
}

function link(source: string, target: string) {
  const from = graph().getNodeById(source)
  const to = graph().getNodeById(target)
  if (from && to) connect(from, to, LINK_TRIES)
}

function setGraph(_nodes: ReelNode[], edges: ReelEdge[]) {
  const keep = new Set(edges.map((e) => `${e.source}>${e.target}`))
  for (const node of graph()._nodes) {
    node.inputs?.forEach((input, slot) => {
      if (input.link === null) return
      const links = graph().links
      const row = links instanceof Map ? links.get(input.link) : links[input.link]
      if (row && !keep.has(`${row.origin_id}>${row.target_id}`)) node.disconnectInput(slot)
    })
  }
  changed()
}

function patch(id: string, data: NodePatch) {
  const node = graph().getNodeById(id)
  const kind = node && kindOf(node)
  if (!node || !kind) return
  write(node, kind, data)
  changed()
}

function viewport() {
  const ds = (app.canvas as unknown as { ds: { scale: number; offset: [number, number] } }).ds
  return { x: ds.offset[0] * ds.scale, y: ds.offset[1] * ds.scale, zoom: ds.scale }
}

const state = () => ({
  id: String((app.graph as unknown as { id?: string }).id ?? ''),
  nodes: allNodes(),
  edges: allEdges(),
  viewport: viewport(),
  addNode,
  link,
  setGraph,
  patch,
})

export const useReel = { getState: state, subscribe }

export const nodeById = (id: string): ReelNode | undefined => {
  const node = graph().getNodeById(id)
  return (node && read(node)) ?? undefined
}

export function kindNode<K extends Kind>(id: string, kind: K): NodeOf<K> | undefined {
  const node = nodeById(id)
  return node?.type === kind ? (node as NodeOf<K>) : undefined
}

export const feedsDownstream = (id: string, slot: number): boolean => !!graph().getNodeById(id)?.outputs?.[slot]?.links?.length

export const currentOutput = (node: ReelNode): string | undefined => node.data.outputs?.[0]

export function wiredStageInput(id: string, slot: string): { url: string; nodeId: string } | null {
  const node = graph().getNodeById(id)
  const link = node?.inputs?.find((i) => i.name === slot)?.link
  if (!node || link == null) return null
  const url = useStageStore().getStage(node)?.inputs.find((i) => i.slot === slot && i.source === 'upstream')?.content
  const links = graph().links
  const row = links instanceof Map ? links.get(link) : links[link]
  return url && row ? { url, nodeId: String(row.origin_id) } : null
}

export const upstream = (id: string): ReelNode[] =>
  allEdges().filter((e) => e.target === id).map((e) => nodeById(e.source)).filter((n): n is ReelNode => !!n)

export function sizeFor(aspect: number): [number, number] {
  return aspect >= 1 ? [BASE, Math.round(BASE / aspect)] : [Math.round(BASE * aspect), BASE]
}

function sizeOf(id: string): [number, number] {
  const node = graph().getNodeById(id)
  return node ? [node.size[0], node.size[1]] : [BASE, BASE]
}

const overlaps = (x: number, y: number, w: number, h: number, skip?: string) => allNodes().some((n) => {
  if (n.id === skip) return false
  const [nw, nh] = sizeOf(n.id)
  return x < n.position.x + nw + GAP / 2 && x + w + GAP / 2 > n.position.x && y < n.position.y + nh + GAP / 2 && y + h + GAP / 2 > n.position.y
})

export function freeNear(at: { x: number; y: number }, w: number, h: number, skip?: string): { x: number; y: number } {
  let y = at.y
  while (overlaps(at.x, y, w, h, skip)) y += h + GAP
  return { x: at.x, y }
}

export const freeSpot = (at: { x: number; y: number }, w: number, h: number) => freeNear(at, w, h)

export function besideSource(source: ReelNode, w: number, h: number): { x: number; y: number } {
  const [sw] = sizeOf(source.id)
  return freeNear({ x: source.position.x + sw + GAP * 1.5, y: source.position.y }, w, h, source.id)
}

export function derive(source: ReelNode, kind: Kind, data: NodePatch, _select = true): string {
  const [w, h] = sizeFor(data.aspect ?? 1)
  const id = addNode(kind, besideSource(source, w, h), data)
  link(source.id, id)
  return id
}

export function focusOn(ids: string[]) {
  const nodes = ids.map((id) => graph().getNodeById(id)).filter((n): n is AnyNode => !!n)
  if (!nodes.length) return
  const canvas = app.canvas as unknown as { selectNodes?: (nodes: LGraphNode[]) => void; fitViewToSelectionAnimated?: () => void }
  canvas.selectNodes?.(nodes)
  canvas.fitViewToSelectionAnimated?.()
}
