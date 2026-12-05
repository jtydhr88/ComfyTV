import { app } from '@/lib/comfyApp'

import { api, loadModelPaths, viewUrl, withModelPaths, type FileRef, type PromptGraph } from './api'

const POLL_MS = 1000

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

export async function queuePrompt(graph: PromptGraph): Promise<string> {
  const client = (app as { api?: { clientId?: string } }).api?.clientId
  await loadModelPaths()
  const res = await api('/prompt', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt: withModelPaths(graph), client_id: client }) })
  const body = await res.json().catch(() => null)
  if (!res.ok) throw new Error(String(body?.error?.message ?? body?.error ?? `prompt failed: ${res.status}`))
  return String(body.prompt_id)
}

export async function promptHistory(promptId: string): Promise<any> {
  const res = await api(`/history/${promptId}`, { cache: 'no-store' })
  return res.ok ? (await res.json())[promptId] : undefined
}

async function queued(promptId: string): Promise<boolean> {
  const res = await api('/queue', { cache: 'no-store' })
  if (!res.ok) return true
  const q = await res.json()
  return [...q.queue_running, ...q.queue_pending].some((item: unknown[]) => String(item[1]) === promptId)
}

async function waitForOutput<T>(promptId: string, pick: (outputs: Record<string, any>) => T | null, watch: () => boolean): Promise<T> {
  let misses = 0
  for (;;) {
    if (!watch()) throw new Error('cancelled')
    const hist = await promptHistory(promptId)
    if (hist) {
      misses = 0
      const messages: any[] = hist.status?.messages ?? []
      const err = messages.find((m) => m[0] === 'execution_error')
      if (err) throw new Error(String(err[1]?.exception_message ?? 'execution failed'))
      if (messages.some((m) => m[0] === 'execution_interrupted')) throw new Error('interrupted')
      if (hist.status?.status_str === 'error') throw new Error('execution failed')
      const value = hist.outputs ? pick(hist.outputs) : null
      if (value !== null) return value
      if (hist.status?.completed) throw new Error('the workflow produced no output')
    } else if (!(await queued(promptId)) && ++misses >= 2) {
      throw new Error('the job is no longer in the queue')
    }
    await sleep(POLL_MS)
  }
}

const filesOf = (out: Record<string, any> | undefined): string[] => {
  const items: FileRef[] = out ? [...(out.images ?? []), ...(out.videos ?? []), ...(out.gifs ?? []), ...(out.audio ?? []), ...(out['3d'] ?? [])] : []
  return items.map(viewUrl)
}

export function waitForFiles(promptId: string, node: string, watch: () => boolean = () => true): Promise<string[]> {
  return waitForOutput(promptId, (outputs) => {
    const files = filesOf(outputs[node])
    return files.length ? files : null
  }, watch)
}

export function waitForText(promptId: string, node: string): Promise<string> {
  return waitForOutput(promptId, (outputs) => outputs[node]?.text?.[0] ?? null, () => true)
}
