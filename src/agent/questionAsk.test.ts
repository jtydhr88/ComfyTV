import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { toTurnId } from './native/schemas/agentApiSchema'
import { useAgentSession } from './native/composables/agent/useAgentSession'
import type { AgentEventSource } from './native/composables/agent/useAgentSession'
import { AgentApiError } from './native/services/agent/agentRestClient'
import type { AgentRestClient } from './native/services/agent/agentRestClient'
import { useAgentConversationStore } from './native/stores/agent/agentConversationStore'

const ASK = {
  message_id: 'm1', ask_id: 'a1', prompt: 'Which sound?',
  options: [{ id: 'own', label: 'My file' }, { id: 'none', label: 'Leave it out' }],
  min_selections: 1, max_selections: 1, allow_other: true
}
const USER = { id: 'u1', thread_id: 't1', seq: 0, role: 'user', status: 'complete', turn_id: 'u1', content: { text: 'add a sound' } }
const RUNNING = { id: 'm1', thread_id: 't1', seq: 1, role: 'assistant', status: 'streaming', turn_id: 'u1', content: { text: 'Looking.', blocks: [] } }

function session(rows: () => unknown[], rest: Partial<AgentRestClient> = {}) {
  const listeners = new Set<(raw: unknown) => void>()
  const statuses = new Set<(live: boolean) => void>()
  const events: AgentEventSource = {
    subscribe: (listener) => (listeners.add(listener), () => listeners.delete(listener)),
    onStatus: (listener) => (statuses.add(listener), () => statuses.delete(listener))
  }
  const getMessages = vi.fn(async () => rows())
  const made = useAgentSession({ rest: { getMessages, ...rest } as unknown as AgentRestClient, events })
  return {
    made,
    getMessages,
    store: useAgentConversationStore(),
    emit: (type: string, data: object) => listeners.forEach((l) => l({ type, data: { thread_id: 't1', message_id: 'm1', ...data } })),
    live: (value: boolean) => statuses.forEach((l) => l(value))
  }
}

describe('a question of the agent', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    const items = new Map([['ComfyTV.Agent.ThreadId', 't1']])
    ;(globalThis as any).localStorage = {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => items.set(key, String(value)),
      removeItem: (key: string) => items.delete(key)
    }
  })

  it('is shown, answered, and stays as a record', async () => {
    localStorage.removeItem('ComfyTV.Agent.ThreadId')
    const answerAsk = vi.fn(async () => ({ status: 'answered' }))
    const s = session(() => [], { answerAsk } as any)
    s.made.start()
    s.store.setThreadId('t1')
    s.store.startTurn(toTurnId('m1'))
    s.emit('agent_ask', ASK)
    expect(s.store.messages.at(-1)?.parts).toMatchObject([{ type: 'runApproval', askId: 'a1', question: { prompt: 'Which sound?', allowOther: true } }])
    await s.made.answerAsk('a1', { selected: [], otherText: 'a bell' })
    expect(answerAsk).toHaveBeenCalledWith('t1', 'a1', [], 'a bell')
    s.emit('agent_ask_resolved', { ask_id: 'a1', status: 'answered', selected: [], other_text: 'a bell' })
    expect(s.store.messages.at(-1)?.parts).toEqual([{ type: 'askRecord', prompt: 'Which sound?', status: 'answered', answer: 'a bell' }])
  })

  it('comes back after a reload with a turn that can be stopped', async () => {
    const cancelMessage = vi.fn(async () => ({ status: 'cancelling' }))
    const s = session(() => [USER, { ...RUNNING, pending_ask: ASK }], { cancelMessage } as any)
    s.made.start()
    await vi.waitFor(() => expect(s.made.isStreaming.value).toBe(true))
    expect(s.store.messages.at(-1)?.parts).toMatchObject([{ type: 'text', text: 'Looking.' }, { type: 'runApproval', question: { prompt: 'Which sound?' } }])
    await s.made.stopTurn()
    expect(cancelMessage).toHaveBeenCalledWith('t1', 'm1')
    s.emit('agent_ask_resolved', { ask_id: 'a1', status: 'cancelled', selected: null })
    s.emit('agent_message_done', { stopped: true, stages: [{ uid: 'x', title: 'Film' }] })
    expect(s.made.isStreaming.value).toBe(false)
    expect(s.store.messages.at(-1)).toMatchObject({ stopped: true, stages: [{ uid: 'x', title: 'Film' }], parts: [{ type: 'text' }, { type: 'askRecord', status: 'cancelled' }] })
  })

  it('goes on with a turn that was working when the page was reloaded', async () => {
    const s = session(() => [USER, RUNNING])
    s.made.start()
    await vi.waitFor(() => expect(s.made.isStreaming.value).toBe(true))
    s.emit('agent_message_delta', { delta: 'Done.' })
    s.emit('agent_message_done', {})
    expect(s.store.messages.at(-1)?.parts).toMatchObject([{ text: 'Looking.' }, { text: 'Done.' }])
    expect(s.made.isStreaming.value).toBe(false)
  })

  it('reads the thread again when the turn to stop has already ended or the connection was lost', async () => {
    let rows: unknown[] = [USER, RUNNING]
    const cancelMessage = vi.fn(async () => { throw new AgentApiError('no active turn', 409, undefined) })
    const s = session(() => rows, { cancelMessage } as any)
    s.made.start()
    await vi.waitFor(() => expect(s.made.isStreaming.value).toBe(true))
    rows = [USER, { ...RUNNING, status: 'interrupted' }]
    await s.made.stopTurn()
    expect(s.made.isStreaming.value).toBe(false)
    expect(s.store.messages.at(-1)?.stopped).toBe(true)

    rows = [USER, RUNNING]
    s.live(true)
    s.live(false)
    s.live(true)
    await vi.waitFor(() => expect(s.made.isStreaming.value).toBe(true))
  })

  it('shows the turn another tab started when a message is sent into it', async () => {
    let rows: unknown[] = [USER, { ...RUNNING, status: 'complete' }]
    const postMessage = vi.fn(async () => { throw new AgentApiError('a turn is already running on this thread', 409, undefined) })
    const s = session(() => rows, { postMessage } as any)
    s.made.start()
    await vi.waitFor(() => expect(s.store.messages).toHaveLength(1))
    expect(s.made.isStreaming.value).toBe(false)
    rows = [...rows, { ...USER, id: 'u2', turn_id: 'u2' }, { ...RUNNING, id: 'm2', turn_id: 'u2', pending_ask: { ...ASK, message_id: 'm2' } }]
    expect(await s.made.sendMessage('louder')).toBe(false)
    expect(s.made.isStreaming.value).toBe(true)
    expect(s.store.activeTurnId).toBe('m2')
    expect(s.store.messages.at(-1)?.parts).toMatchObject([{ type: 'text', text: 'Looking.' }, { type: 'runApproval', question: { prompt: 'Which sound?' } }])
    expect(s.store.messages.flatMap((m) => m.parts).some((p) => p.type === 'notice')).toBe(false)
  })

  it('keeps one copy of a running turn when the panel is opened again', async () => {
    const s = session(() => [USER, RUNNING])
    s.store.setThreadId('t1')
    s.store.recordUser(toTurnId('m1'), 'add a sound')
    s.store.startTurn(toTurnId('m1'))
    s.made.start()
    await vi.waitFor(() => expect(s.getMessages).toHaveBeenCalled())
    await vi.waitFor(() => expect(s.made.isStreaming.value).toBe(true))
    expect(s.store.entries.map((e) => e.role)).toEqual(['user', 'assistant'])
    s.emit('agent_message_delta', { delta: 'Done.' })
    expect(s.store.messages.at(-1)?.parts.at(-1)).toMatchObject({ text: 'Done.' })
  })
})
