import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'

import { toTurnId } from './native/schemas/agentApiSchema'
import type { AgentRestClient } from './native/services/agent/agentRestClient'
import { useAgentConversationStore } from './native/stores/agent/agentConversationStore'
import { useAgentSession } from './native/composables/agent/useAgentSession'
import type { AgentEventSource } from './native/composables/agent/useAgentSession'

function eventBus() {
  const listeners = new Set<(raw: unknown) => void>()
  const source: AgentEventSource = {
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    }
  }
  const emit = (raw: unknown) => listeners.forEach((listener) => listener(raw))
  return { source, emit }
}

describe('approval card', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    const items = new Map<string, string>()
    ;(globalThis as any).localStorage = {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => items.set(key, String(value)),
      removeItem: (key: string) => items.delete(key)
    }
  })

  it('answers an approval card after the turn ended and removes it once resolved', async () => {
    const bus = eventBus()
    const answered: string[] = []
    const rest = {
      answerAsk: async (_thread: string, askId: string) => {
        answered.push(askId)
        return { status: 'answered' }
      }
    } as unknown as AgentRestClient
    const session = useAgentSession({ rest, events: bus.source })
    session.start()
    const store = useAgentConversationStore()
    store.setThreadId('t1')
    store.startTurn(toTurnId('m1'))
    bus.emit({
      type: 'agent_ask',
      data: { thread_id: 't1', message_id: 'm1', ask_id: 'a1', prompt: 'Run stage 3?', options: [], min_selections: 1, max_selections: 1, allow_other: false, kind: 'run_approval', context: { workflow_name: 'Run stage 3?' } }
    })
    bus.emit({ type: 'agent_message_done', data: { thread_id: 't1', message_id: 'm1' } })
    expect(store.messages.at(-1)?.parts.some((p) => p.type === 'runApproval')).toBe(true)
    await session.answerAsk('a1', 'cancel')
    expect(answered).toEqual(['a1'])
    bus.emit({
      type: 'agent_ask_resolved',
      data: { thread_id: 't1', message_id: 'm1', ask_id: 'a1', status: 'answered', selected: ['cancel'] }
    })
    expect(store.messages.at(-1)?.parts.some((p) => p.type === 'runApproval')).toBe(false)
  })
})
