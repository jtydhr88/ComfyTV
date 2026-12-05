<template>
  <div class="d3c">
    <div class="d3c-chips">
      <span :class="['d3c-chip', `is-${plugin.status}`]">{{ t(dirty ? 'd3c.unsaved' : STATUS[plugin.status]) }}</span>
      <span :class="['d3c-chip', `is-mcp-${mcp}`]">{{ t(`d3c.mcp.${mcp}`) }}</span>
    </div>
    <div v-if="plugin.status === 'storedUntrusted'" class="d3c-hint">
      {{ t('d3c.untrustedHint') }}
      <button @click="trust = true">{{ t('d3c.trustRun') }}</button>
    </div>
    <textarea v-model="draft" class="d3c-code" spellcheck="false" :placeholder="placeholder" @keydown="key" />
    <div v-if="plugin.status === 'error' && plugin.error" class="d3c-error">{{ plugin.error }}</div>
    <button class="d3-primary" :disabled="!draft.trim() && !saved?.code" @click="save">{{ t('d3c.saveRun') }}</button>
    <div class="d3c-actions">
      <button :disabled="!dirty" @click="draft = saved?.code ?? ''">{{ t('d3c.restore') }}</button>
      <button :disabled="plugin.status !== 'running' && plugin.status !== 'error'" @click="reset">{{ t('d3c.reset') }}</button>
      <button :disabled="!saved?.enabled" @click="commit({ ...scene(), plugin: { code: saved!.code, enabled: false } })">{{ t('d3c.disable') }}</button>
      <button :disabled="!trusted" @click="revoke">{{ t('d3c.revoke') }}</button>
    </div>
    <Teleport v-if="trust" :to="portalTarget()">
      <div class="d3-sheet-mask d3-scope" @click="trust = false">
        <div class="d3c-trust" role="dialog" @click.stop>
          <b>{{ t('d3c.trustTitle') }}</b>
          <p>{{ t('d3c.trustDescription') }}</p>
          <div class="d3c-trust-actions">
            <button @click="trust = false">{{ t('d3c.cancel') }}</button>
            <button class="is-primary" @click="run">{{ t('d3c.trustRun') }}</button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { useIntervalFn } from '@vueuse/core'
import { computed, ref, watch } from 'vue'

import { t } from '@/director3d/host/i18n'
import { portalTarget } from '@/director3d/host/popover'
import { socketState } from '@/director3d/host/ws'
import { commit } from '@/director3d/edit'
import { isTrusted, setTrusted, syncPlugin, usePlugin, type PluginStatus } from '@/director3d/plugin'
import { scene, useDirector } from '@/director3d/store'
import '@/director3d/styles/director3d.css'

const STATUS: Record<PluginStatus, string> = {
  empty: 'd3c.status.empty',
  storedUntrusted: 'd3c.status.storedUntrusted',
  running: 'd3c.status.running',
  error: 'd3c.status.error',
  disabled: 'd3c.status.disabled',
}
const MCP_POLL_MS = 2000
const DEBUG_MS = 6000

const saved = useDirector((s) => s.composition?.plugin)
const plugin = usePlugin()
const draft = ref(saved.value?.code ?? '')
const trust = ref(false)
const socket = ref(socketState())
const now = ref(Date.now())

const dirty = computed(() => draft.value !== (saved.value?.code ?? ''))
const trusted = ref(isTrusted())
const placeholder = computed(() => `const a = director.find('${t('d3.characterLabel', 'A')}')\ndirector.onFrame((dt) => { a.rotation.y += dt })`)
const mcp = computed(() => {
  if (Math.max(now.value, plugin.value.agentAt) - plugin.value.agentAt < DEBUG_MS) return 'debugging'
  return socket.value === WebSocket.OPEN ? 'connected' : socket.value === WebSocket.CONNECTING ? 'connecting' : 'disconnected'
})

watch(() => saved.value?.code, (code) => { draft.value = code ?? '' })

useIntervalFn(() => {
  socket.value = socketState()
  now.value = Date.now()
}, MCP_POLL_MS)

function save() {
  commit({ ...scene(), plugin: { code: draft.value, enabled: true } })
  if (draft.value.trim() && !isTrusted()) trust.value = true
}

function key(e: KeyboardEvent) {
  if (!(e.ctrlKey || e.metaKey) || e.key !== 's') return
  e.preventDefault()
  save()
}

function reset() {
  const { engine, composition, notify } = useDirector.getState()
  if (!engine) return notify(t('d3c.viewportNotReady'))
  syncPlugin(engine, composition, true)
}

function revoke() {
  setTrusted(false)
  trusted.value = isTrusted()
  syncPlugin(useDirector.getState().engine, scene(), true)
}

function run() {
  const { engine, composition, notify } = useDirector.getState()
  if (!setTrusted(true)) return notify(t('d3c.trustStorageFailed'))
  trusted.value = true
  if (!engine) notify(t('d3c.viewportNotReady'))
  syncPlugin(engine, composition, true)
  trust.value = false
}
</script>
