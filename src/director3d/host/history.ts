import { api, viewUrl, type FileRef } from '@/director3d/host/api'
import { create } from '@/director3d/host/zustand'

export interface HistoryEntry { src: string; name: string; kind: 'image' | 'video'; created: number }

const IMAGE = /\.(png|jpe?g|webp|gif|bmp)$/i

export const useHistory = create<{ entries: HistoryEntry[] }>(() => ({ entries: [] }))

interface Run {
  outputs?: Record<string, { images?: FileRef[] }>
  status?: { messages?: [string, { timestamp?: number }][] }
}

function entriesOf(run: Run): HistoryEntry[] {
  const created = run.status?.messages?.find((m) => m[0] === 'execution_start')?.[1]?.timestamp ?? 0
  return Object.values(run.outputs ?? {})
    .flatMap((o) => o.images ?? [])
    .filter((f) => f.type === 'output' && IMAGE.test(f.filename))
    .map((f) => ({ src: viewUrl(f), name: f.filename, kind: 'image' as const, created }))
}

export async function loadHistory() {
  const res = await api('/history?max_items=200', { cache: 'no-store' })
  if (!res.ok) throw new Error(`history failed: ${res.status}`)
  const runs = Object.values((await res.json()) as Record<string, Run>)
  const seen = new Set<string>()
  const entries = runs.flatMap(entriesOf).sort((a, b) => b.created - a.created).filter((e) => !seen.has(e.src) && seen.add(e.src))
  useHistory.setState({ entries })
}
