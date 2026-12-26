import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'

import { toTurnId } from '../../schemas/agentApiSchema'
import type { AgentRestClient } from '../../services/agent/agentRestClient'
import { useAgentConversationStore } from '../../stores/agent/agentConversationStore'
import { useAgentSession } from './useAgentSession'
import type { AgentEventSource } from './useAgentSession'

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

describe('useAgentSession', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    const items = new Map<string, string>()
    ;(globalThis as any).localStorage = {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => items.set(key, String(value)),
      removeItem: (key: string) => items.delete(key)
    }
  })

  it('applies each streamed event once when an earlier session was never stopped', () => {
    const bus = eventBus()
    const rest = {} as AgentRestClient
    useAgentSession({ rest, events: bus.source }).start()
    useAgentSession({ rest, events: bus.source }).start()
    const store = useAgentConversationStore()
    store.startTurn(toTurnId('m1'))
    for (const delta of ['Hello', ' world'])
      bus.emit({
        type: 'agent_message_delta',
        data: { thread_id: 't1', message_id: 'm1', delta }
      })
    const part = store.messages.at(-1)?.parts.at(-1)
    expect(part).toMatchObject({ type: 'text', text: 'Hello world' })
    bus.emit({
      type: 'agent_ask',
      data: {
        thread_id: 't1', message_id: 'm1', ask_id: 'a1', kind: 'app_effect', prompt: 'Pack: change it?',
        context: { app: 'Pack', effect: 'edit' }, options: [{ id: 'once', label: 'Once' }, { id: 'deny', label: 'No' }],
        min_selections: 1, max_selections: 1, allow_other: false
      }
    })
    expect(store.messages.at(-1)?.parts.filter((p) => p.type === 'runApproval')).toMatchObject([
      { askId: 'a1', ask: { app: 'Pack', options: [{ id: 'once' }, { id: 'deny' }] } }
    ])
  })
})
