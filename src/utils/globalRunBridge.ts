const COMFYTV_PREFIX = 'ComfyTV.'
const OUT_BRIDGE_PREFIX = 'ComfyTV.BridgeFrom'

export function isComfyTVClass(classType: string): boolean {
  return classType.startsWith(COMFYTV_PREFIX)
}

export function isOutBridgeClass(classType: string): boolean {
  return classType.startsWith(OUT_BRIDGE_PREFIX)
}

export interface GlobalRunRewriteDeps {
  getSnapshot: (originId: string, slot: number) => string | null | undefined
}

export interface GlobalRunRewriteResult {
  output: Record<string, any>
  missing: string[]
}

export function rewriteGlobalRunOutput(
  output: Record<string, any>,
  { getSnapshot }: GlobalRunRewriteDeps,
): GlobalRunRewriteResult {
  const missing: string[] = []
  const kept: Record<string, any> = {}

  for (const [id, node] of Object.entries(output)) {
    const ct = String(node?.class_type ?? '')
    if (isComfyTVClass(ct) && !isOutBridgeClass(ct)) continue
    kept[id] = node
  }

  for (const [id, node] of Object.entries(kept)) {
    if (!isOutBridgeClass(String(node?.class_type ?? ''))) continue
    const inputs = node?.inputs
    if (!inputs || typeof inputs !== 'object') continue

    let clonedInputs: Record<string, any> | null = null
    for (const key of Object.keys(inputs)) {
      const val = inputs[key]
      if (!Array.isArray(val) || val.length !== 2) continue
      const originId = String(val[0])
      const originSlot = Number(val[1]) || 0
      const snap = getSnapshot(originId, originSlot)
      if (snap != null) {
        const target = clonedInputs ?? (clonedInputs = { ...inputs })
        target[key] = snap
      } else {
        const label = String(node?._meta?.title || node?.class_type || `#${id}`)
        missing.push(`${label} (#${id})`)
      }
    }
    if (clonedInputs) kept[id] = { ...node, inputs: clonedInputs }
  }

  return { output: kept, missing }
}

interface StageSnapshotSource {
  getStage: (node: any) => { output: string | null; outputs: (string | null)[] } | undefined
}

export interface InstallGlobalRunBridgeDeps {
  resolveStore: () => StageSnapshotSource
  toast: (opts: { severity: string; summary: string; detail: string; life: number }) => void
  t: (key: string, params?: Record<string, unknown>) => string
}

function stageCardRun(app: any, output: Record<string, any>, id: string): (() => unknown) | null {
  const ct = String(output[id]?.class_type ?? '')
  if (!isComfyTVClass(ct) || isOutBridgeClass(ct)) return null
  const node = app.graph?.getNodeById?.(Number(id)) ?? app.graph?.getNodeById?.(id)
  const api = node?.__comfytvStageApi
  if (typeof api?.onRunRequest !== 'function' || api.variant === 'loader') return null
  return api.onRunRequest
}

function upstreamIds(output: Record<string, any>, ids: string[]): Set<string> {
  const seen = new Set<string>()
  const stack = [...ids]
  while (stack.length) {
    for (const val of Object.values(output[stack.pop()!]?.inputs ?? {})) {
      if (!Array.isArray(val) || val.length !== 2) continue
      const src = String(val[0])
      if (seen.has(src) || !(src in output)) continue
      seen.add(src)
      stack.push(src)
    }
  }
  return seen
}

export function installGlobalRunBridge(app: any, deps: InstallGlobalRunBridgeDeps): boolean {
  if (app.__comfytvQueuePatched || typeof app.api?.queuePrompt !== 'function') return false
  app.__comfytvQueuePatched = true

  const cardRuns = new Map<string, Promise<unknown>>()
  const runCard = (id: string, run: () => unknown) => {
    if (cardRuns.has(id)) return
    cardRuns.set(id, Promise.resolve(run()).finally(() => cardRuns.delete(id)).catch(() => {}))
  }

  const origQueue = app.api.queuePrompt.bind(app.api)
  app.api.queuePrompt = async (number: number, data: any, options: any = {}) => {
    if (data?.__comfytvOwnRun) {
      if (data && typeof data === 'object') delete data.__comfytvOwnRun
      return origQueue(number, data, options)
    }
    const targets: string[] = (options?.partialExecutionTargets ?? []).map(String)
    if (targets.length && data?.output) {
      const cards = new Map<string, () => unknown>()
      for (const id of targets) {
        const run = stageCardRun(app, data.output, id)
        if (run) cards.set(id, run)
      }
      const upstream = upstreamIds(data.output, targets)
      if (cards.size && !targets.some(id => upstream.has(id))) {
        for (const [id, run] of cards) runCard(id, run)
        const rest = targets.filter(id => !cards.has(id))
        if (!rest.length) return { prompt_id: '', number, node_errors: {} }
        options = { ...options, partialExecutionTargets: rest }
      }
    }
    const isGlobalRun = !targets.length
    if (isGlobalRun && data?.output) {
      const store = deps.resolveStore()
      const getSnapshot = (originId: string, slot: number) => {
        const gn = app.graph?.getNodeById?.(Number(originId))
                ?? app.graph?.getNodeById?.(String(originId))
        const st = gn ? store.getStage(gn) : undefined
        if (!st) return null
        const slotted = st.outputs?.[slot]
        if (slotted != null) return slotted
        if (slot === 0 && st.output) return st.output
        return null
      }

      const { output: rewritten, missing } = rewriteGlobalRunOutput(data.output, { getSnapshot })

      if (missing.length > 0) {
        deps.toast({
          severity: 'warn',
          summary: deps.t('error.upstreamNotReady'),
          detail: deps.t('error.upstreamNotReadyDetail', { list: [...new Set(missing)].join(', ') }),
          life: 6000,
        })
        return { prompt_id: '', number, node_errors: {} }
      }

      if (Object.keys(rewritten).length === 0) {
        deps.toast({
          severity: 'info',
          summary: 'ComfyTV',
          detail: deps.t('run.stagesRunPerNode'),
          life: 4000,
        })
        return { prompt_id: '', number, node_errors: {} }
      }

      data = { ...data, output: rewritten }
    }
    return origQueue(number, data, options)
  }
  return true
}
