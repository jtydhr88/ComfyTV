import { comfyToolLabel } from '@/agent/host/comfytv/toolNames'
import { api, send } from '@/director3d/host/api'
import { t } from '@/director3d/host/i18n'
import { fill } from '@/director3d/host/prompt'
import { create } from '@/director3d/host/zustand'
import stage from '@/director3d/prompts/stage.md?raw'

export const stageContext = (nodeId: string) => fill(stage, { node: nodeId })

export interface ToolCall { type: 'tool_call'; tool_call_id: string; tool_name: string; status: string; duration_ms?: number }
export interface TextBlock { type: 'text'; text: string }
export type Block = ToolCall | TextBlock | { type: 'notice' | 'ask' | 'skill' | 'ref'; text?: string }

export interface Row {
  id: string
  role: 'user' | 'assistant'
  status: 'complete' | 'streaming' | 'error' | 'interrupted'
  content: { text: string; blocks?: Block[]; attachments?: string[]; attachment_previews?: Record<string, string> }
}

export interface Ref { src: string; name: string }

interface Session { threadId: string; rows: Row[] }

export const useComposer = create<Record<string, Session>>(() => ({}))

export const isRunning = (rows: Row[]) => rows.at(-1)?.role === 'assistant' && rows.at(-1)!.status === 'streaming'

const isTool = (b: Block): b is ToolCall => b.type === 'tool_call'

export const toolName = (name: string) => name.split('__').at(-1)!

export function stepLabel(call: ToolCall): string {
  const state = call.status === 'running' ? 'run' : call.status === 'error' ? 'fail' : 'done'
  const name = toolName(call.tool_name)
  const key = `agent.tool.${name}.${state}`
  const label = t(key)
  return label === key ? t(`pask.tool.${state}`, comfyToolLabel(name)) : label
}

export function progress(rows: Row[]): string {
  const m = rows.at(-1)
  if (m?.role !== 'assistant') return t('d3t.generating')
  const step = [...(m.content.blocks ?? [])].reverse().find((b): b is ToolCall => isTool(b) && b.status === 'running')
  return step ? stepLabel(step) : m.content.text.trim() || t('d3t.generating')
}

const inputName = (src: string) => {
  const q = new URL(src, location.origin).searchParams
  const sub = q.get('subfolder')
  return `${sub ? `${sub}/` : ''}${q.get('filename')}`
}

export async function refresh(nodeId: string) {
  const session = useComposer.getState()[nodeId]
  if (!session) return
  const res = await api(`/comfytv/agent/threads/${session.threadId}/messages`, { cache: 'no-store' })
  if (!res.ok) return
  const rows = await res.json() as Row[]
  if (useComposer.getState()[nodeId]?.threadId === session.threadId) useComposer.setState({ [nodeId]: { ...session, rows } })
}

export async function sendMessage(nodeId: string, text: string, refs: Ref[]) {
  const threadId = useComposer.getState()[nodeId]?.threadId ?? 'new'
  const res = await api(`/comfytv/agent/threads/${threadId}/messages`, send('POST', { content: text, attachments: refs.map((r) => inputName(r.src)), context: stageContext(nodeId) }))
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(String(body.error ?? t('llm.agentCallFailed', res.status)))
  useComposer.setState({ [nodeId]: { threadId: String(body.thread_id), rows: useComposer.getState()[nodeId]?.rows ?? [] } })
  await refresh(nodeId)
}
