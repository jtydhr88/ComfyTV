import * as THREE from 'three'
import { create } from '@/director3d/host/zustand'

import { t } from '@/director3d/host/i18n'
import { nodeById, useReel } from '@/director3d/host/reel'
import type { DirectorEngine } from '@/director3d/engine'
import { normalizeComposition, type Composition } from '@/director3d/model'
import { useDirector } from '@/director3d/store'

export type PluginStatus = 'empty' | 'storedUntrusted' | 'running' | 'error' | 'disabled'

interface PluginState { status: PluginStatus; error: string; agentAt: number }

export const usePlugin = create<PluginState>(() => ({ status: 'empty', error: '', agentAt: 0 }))

const TRUST_KEY = 'comfytv.directorTrust'
const UNTRUSTED = 'saved but not run: the user has to trust this project in the director Code panel first'

function trustKey(): string {
  let user = ''
  try { user = localStorage.getItem('Comfy.userId') ?? '' } catch { user = '' }
  return `${user}:${useReel.getState().id}`
}

function trustList(): string[] {
  try { return JSON.parse(localStorage.getItem(TRUST_KEY) ?? '[]') } catch { return [] }
}

export const isTrusted = () => trustList().includes(trustKey())

export function setTrusted(on: boolean): boolean {
  const key = trustKey()
  const next = trustList().filter((k) => k !== key)
  try {
    localStorage.setItem(TRUST_KEY, JSON.stringify(on ? [...next, key] : next))
  } catch {
    return false
  }
  return isTrusted() === on
}

let active: { engine: DirectorEngine; group: THREE.Group; hooks: ((dt: number) => void)[]; cleanup: unknown } | null = null
let synced: { engine: DirectorEngine | null; plugin: Composition['plugin'] } | null = null

export function closePlugin() {
  synced = null
  stopPlugin()
}

function stopPlugin() {
  if (!active) return
  const { engine, group, hooks, cleanup } = active
  active = null
  for (const h of hooks) engine.frameHooks.delete(h)
  try {
    if (typeof cleanup === 'function') cleanup()
  } finally {
    group.removeFromParent()
    engine.invalidate()
  }
}

function startPlugin(engine: DirectorEngine, code: string) {
  stopPlugin()
  const group = new THREE.Group()
  group.name = 'DirectorPlugin'
  engine.scene.add(group)
  const keepDrawing = () => {}
  const run = { engine, group, hooks: [keepDrawing] as ((dt: number) => void)[], cleanup: undefined as unknown }
  active = run
  engine.frameHooks.add(keepDrawing)
  const fail = (e: unknown) => {
    if (active === run) stopPlugin()
    usePlugin.setState({ status: 'error', error: e instanceof Error ? e.message : String(e) })
  }
  const director = {
    THREE,
    scene: engine.scene,
    root: engine.root,
    camera: engine.editorCamera,
    renderer: engine.renderer,
    group,
    composition: () => useDirector.getState().composition,
    find: (name: string) => {
      const c = useDirector.getState().composition
      const all = c ? [...c.characters, ...c.props, ...c.cameras, ...c.emptyObjects] as { id: string; label?: string; name?: string }[] : []
      const hit = all.find((e) => e.id === name || e.label === name || e.name === name)
      return hit ? engine.sync.objectOf(hit.id) : null
    },
    names: () => {
      const c = useDirector.getState().composition
      return c ? ([...c.characters, ...c.props, ...c.cameras, ...c.emptyObjects] as { id: string; label?: string; name?: string }[]).map((e) => ({ id: e.id, name: e.label ?? e.name ?? e.id })) : []
    },
    onFrame: (fn: (dt: number) => void) => {
      const hook = (dt: number) => { try { fn(dt) } catch (e) { fail(e) } }
      run.hooks.push(hook)
      engine.frameHooks.add(hook)
    },
  }
  try {
    run.cleanup = new Function('director', 'THREE', code)(director, THREE)
    usePlugin.setState({ status: 'running', error: '' })
  } catch (e) {
    fail(e)
  }
}

export function syncPlugin(engine: DirectorEngine | null, c: Composition | null, force = false) {
  const plugin = c?.plugin
  if (!force && synced?.engine === engine && synced.plugin === plugin) return
  synced = { engine, plugin }
  const idle: PluginStatus | null = !plugin?.code.trim() ? 'empty' : !plugin.enabled ? 'disabled' : !isTrusted() ? 'storedUntrusted' : null
  if (idle || !engine) {
    stopPlugin()
    if (idle) usePlugin.setState({ status: idle, error: '' })
    return
  }
  startPlugin(engine, plugin!.code)
}

export function directorCode(args: Record<string, unknown>) {
  const nodeId = typeof args.target_node === 'string' ? args.target_node : ''
  const node = nodeById(nodeId)
  if (node?.type !== 'director3d') throw new Error(`no director node ${JSON.stringify(nodeId)}; call get_canvas for ids`)
  const editor = useDirector.getState()
  const open = editor.nodeId === nodeId && editor.composition ? editor : null
  const current = open ? open.composition! : normalizeComposition(node.data.composition, t('d3.cameraLabel', 1))
  if (typeof args.code !== 'string') return { target_node: nodeId, code: current.plugin?.code ?? '', enabled: !!current.plugin?.enabled }
  usePlugin.setState({ agentAt: Date.now() })
  const next = { ...current, plugin: { code: args.code, enabled: true } }
  if (!open) {
    useReel.getState().patch(nodeId, { composition: next })
    return { target_node: nodeId, status: isTrusted() ? 'saved' : 'storedUntrusted', note: isTrusted() ? 'the code runs when the user opens this director node' : UNTRUSTED }
  }
  open.commit(next)
  syncPlugin(open.engine, next)
  const { status, error } = usePlugin.getState()
  return { target_node: nodeId, status, ...(error ? { error } : {}), ...(status === 'storedUntrusted' ? { note: UNTRUSTED } : {}) }
}
