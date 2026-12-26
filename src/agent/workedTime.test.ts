import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { describe, expect, it } from 'vitest'
import { createI18n } from 'vue-i18n'

import zh from './locales/zh.json'
import WorkSummary from './native/components/agent/message/WorkSummary.vue'
import { toTurnId } from './native/schemas/agentApiSchema'
import { useAgentConversationStore } from './native/stores/agent/agentConversationStore'

describe('the time a turn took', () => {
  it('is the time the server measured, not the sum of its steps', () => {
    setActivePinia(createPinia())
    const store = useAgentConversationStore()
    const at = { thread_id: 't', message_id: 'm' }
    store.setThreadId('t')
    store.startTurn(toTurnId('m'))
    store.ingest({ type: 'agent_tool_call', data: { ...at, tool_call_id: 'c', tool_name: 'x', status: 'success', duration_ms: 159000 } })
    store.ingest({ type: 'agent_message_done', data: { ...at, usage: null, duration_ms: 482000 } })
    expect(store.messages[0].workedMs).toBe(482000)
    const i18n = createI18n({ legacy: false, locale: 'zh', messages: { zh: zh as any } })
    const text = mount(WorkSummary, { props: { parts: [], workedMs: store.messages[0].workedMs }, global: { plugins: [i18n] } }).text()
    expect(text).toContain('8 分 2 秒')
  })
})
