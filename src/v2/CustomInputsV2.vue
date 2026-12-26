<template>
  <div class="v2-cin" @pointerdown.stop>
    <div v-if="!io.outputs.length && !io.inputs.length" class="v2-cin__hint">
      {{ hasWorkflow ? t('v2.custom.hint') : t('v2.custom.noWorkflow') }}
    </div>
    <div v-if="mediaInputs.length" class="v2-cin__chips">
      <span
        v-for="it in mediaInputs"
        :key="it.key ?? it.node + '/' + it.input"
        class="v2-cin__chip"
        :data-wired="isWired(it) || isRefCovered(it) ? '1' : ''"
        :title="`${it.label} · ${mediaStatus(it)}`"
      >
        <span class="v2-cin__dot" :data-kind="it.kind" :data-wired="isWired(it) || isRefCovered(it) ? '1' : ''" />
        {{ it.label }}<span v-if="it.required" class="v2-cin__req">*</span>
      </span>
    </div>
    <template v-for="section in sections" :key="section.name">
    <div v-if="section.name" class="v2-cin__group">{{ section.name }}</div>
    <div v-for="it in section.inputs" :key="it.key ?? it.node + '/' + it.input" class="v2-cin__row" :data-wide="it.kind === 'text' ? '1' : ''">
      <span class="v2-cin__label" :title="`${it.node}.${it.input}`">
        <span class="v2-cin__dot" :data-kind="it.kind" :data-wired="isWired(it) ? '1' : ''" />
        {{ it.label }}
      </span>
      <div v-if="it.kind === 'text' && isWired(it)" class="v2-cin__control v2-cin__linked" :title="wiredText(it)">
        <div class="v2-cin__linkedtext">{{ wiredText(it) || t('v2.custom.linked') }}</div>
      </div>
      <div v-else-if="it.kind === 'text'" class="v2-cin__control">
        <ComfyTVText
          :model-value="strVal(it)"
          :multiline="true"
          :rows="2"
          @update:model-value="setVal(it, $event)"
        />
      </div>
      <div v-else-if="it.kind === 'param' && it.random" class="v2-cin__control v2-cin__random">
        🎲 {{ t('v2.custom.randomEachRun') }}
      </div>
      <div v-else-if="it.kind === 'param'" class="v2-cin__control">
        <ComfyTVSelect
          v-if="it.ptype === 'COMBO' || comboOptions(it).length"
          :model-value="strVal(it)"
          :options="comboOptions(it)"
          :filterable="comboOptions(it).length > 12"
          @update:model-value="setChoice(it, $event)"
        />
        <ComfyTVToggle
          v-else-if="it.ptype === 'BOOLEAN'"
          :model-value="Boolean(val(it))"
          @update:model-value="setVal(it, $event)"
        />
        <ComfyTVSlider
          v-else-if="isSlider(it)"
          :model-value="numVal(it)"
          :min="propNum(it, 'min')!"
          :max="propNum(it, 'max')!"
          :step="propNum(it, 'step') ?? (it.ptype === 'INT' ? 1 : 0.01)"
          :precision="it.ptype === 'INT' ? 0 : undefined"
          @update:model-value="setVal(it, $event)"
        />
        <ComfyTVNumber
          v-else-if="it.ptype === 'INT' || it.ptype === 'FLOAT'"
          :model-value="numVal(it)"
          :min="propNum(it, 'min')"
          :max="propNum(it, 'max')"
          :step="propNum(it, 'step') ?? (it.ptype === 'INT' ? 1 : 0.01)"
          :precision="it.ptype === 'INT' ? 0 : undefined"
          @update:model-value="setVal(it, $event)"
        />
        <div v-else-if="it.ptype === 'COLOR'" class="v2-cin__color">
          <input type="color" :value="hexVal(it)" :title="it.label" @input="setVal(it, ($event.target as HTMLInputElement).value)" />
          <ComfyTVText :model-value="strVal(it)" @update:model-value="setVal(it, $event)" />
        </div>
        <ComfyTVText
          v-else
          :model-value="strVal(it)"
          @update:model-value="setVal(it, $event)"
        />
      </div>
    </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import ComfyTVNumber from '@/components/widgets/ComfyTVNumber.vue'
import ComfyTVSelect from '@/components/widgets/ComfyTVSelect.vue'
import ComfyTVSlider from '@/components/widgets/ComfyTVSlider.vue'
import ComfyTVText from '@/components/widgets/ComfyTVText.vue'
import ComfyTVToggle from '@/components/widgets/ComfyTVToggle.vue'
import { type MediaTable, readMediaTable, subscribeMediaTable } from '@/composables/stages/mediaOrder'
import { mediaEntryUrl } from '@/composables/stages/mediaOrderSync'
import { type ParamItem, parseParamItems, serializeParamItems } from '@/composables/stages/useCustomParams'
import type { LGraphNode } from '@/lib/comfyApp'
import type { StageState } from '@/stores/stageStore'
import { bindWidgetCallback, readWidgetStr, writeWidget } from '@/utils/widget'
import { type CustomIo, type CustomIoInput, isMediaKind, slotName } from '@/v2/customIo'

const props = defineProps<{
  node: LGraphNode
  state: StageState
  io: CustomIo
  hasWorkflow: boolean
}>()

const { t } = useI18n()
const items = ref<ParamItem[]>([])

function readItems(): ParamItem[] {
  return parseParamItems(readWidgetStr(props.node, 'custom_params', '{}'))
}
const media = ref<MediaTable>(readMediaTable(props.node))
let unsubMedia: (() => void) | null = null
onMounted(() => {
  items.value = readItems()
  bindWidgetCallback(props.node, 'custom_params', () => { items.value = readItems() })
  media.value = readMediaTable(props.node)
  unsubMedia = subscribeMediaTable(props.node, () => { media.value = readMediaTable(props.node) })
})
onBeforeUnmount(() => { unsubMedia?.() })

function mediaEntryOf(it: CustomIoInput) {
  if (it.kind !== 'image' && it.kind !== 'video' && it.kind !== 'audio') return null
  return media.value[it.kind][it.slot ?? 0] ?? null
}
function isRefCovered(it: CustomIoInput): boolean {
  const e = mediaEntryOf(it)
  return !!e && e.src !== 'link'
}

const byKey = computed(() => new Map(items.value.map(it => [it.key, it.value])))
const mediaInputs = computed(() => props.io.inputs.filter(it => isMediaKind(it.kind)))
const editorInputs = computed(() => props.io.inputs.filter(it => !isMediaKind(it.kind) && !(it.kind === 'text' && it.prompt)))
const sections = computed(() => {
  const byName = new Map<string, CustomIoInput[]>([['', []]])
  for (const it of editorInputs.value) {
    const name = it.group ?? ''
    byName.set(name, [...(byName.get(name) ?? []), it])
  }
  return [...byName].map(([name, inputs]) => ({ name, inputs }))
})
function mediaStatus(it: CustomIoInput): string {
  return isWired(it) ? t('v2.custom.linked') : isRefCovered(it) ? t('v2.custom.viaRef') : t('v2.custom.unlinked')
}

function val(it: CustomIoInput): unknown {
  const key = it.key ?? ''
  return byKey.value.has(key) ? byKey.value.get(key) : it.default
}
function strVal(it: CustomIoInput): string {
  const v = val(it)
  return v == null ? '' : String(v)
}
function hexVal(it: CustomIoInput): string {
  const v = strVal(it)
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])[0-9a-f]?$/i.exec(v)
  return short ? `#${short.slice(1).map(c => c + c).join('')}` : v.slice(0, 7)
}
function numVal(it: CustomIoInput): number | null {
  const n = Number(val(it))
  return Number.isFinite(n) ? n : null
}
function propNum(it: CustomIoInput, k: string): number | undefined {
  const v = it.props?.[k]
  return typeof v === 'number' ? v : undefined
}
function isSlider(it: CustomIoInput): boolean {
  if (it.ptype !== 'INT' && it.ptype !== 'FLOAT') return false
  const min = propNum(it, 'min'), max = propNum(it, 'max')
  return min !== undefined && max !== undefined && max - min <= 1000
}
function comboOptions(it: CustomIoInput): string[] {
  const v = it.props?.values
  return Array.isArray(v) ? v.map(String) : []
}
function setChoice(it: CustomIoInput, picked: string | number) {
  setVal(it, (it.props?.values as unknown[]).find(v => String(v) === String(picked)) ?? picked)
}
function setVal(it: CustomIoInput, value: unknown) {
  const key = it.key ?? ''
  const next = items.value.filter(x => x.key !== key)
  next.push({ key, value, base: it.default })
  items.value = next
  writeWidget(props.node, 'custom_params', serializeParamItems(next))
}

function slotOf(it: CustomIoInput): string | null {
  return it.kind === 'param' ? null : slotName(it.kind, it.slot ?? 0)
}
function isWired(it: CustomIoInput): boolean {
  if (isMediaKind(it.kind)) return mediaEntryOf(it)?.src === 'link'
  const slot = slotOf(it)
  if (!slot) return false
  const inp = props.state.inputs.find(i => i.slot === slot)
  return !!inp && inp.source !== 'empty'
}
function wiredText(it: CustomIoInput): string {
  void props.state.inputs
  const e = mediaEntryOf(it)
  if (e) return mediaEntryUrl(props.node, e) ?? ''
  const slot = slotOf(it)
  const inp = slot ? props.state.inputs.find(i => i.slot === slot) : null
  return inp?.content ?? ''
}
</script>

<style scoped>
.v2-cin {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.v2-cin__hint {
  padding: 4px 2px;
  color: var(--v2-text-muted);
  font: 500 11px/1.4 system-ui, sans-serif;
}
.v2-cin__row {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 24px;
}
.v2-cin__row[data-wide="1"] { flex-direction: column; align-items: stretch; gap: 3px; }
.v2-cin__group {
  margin-top: 6px;
  padding-bottom: 3px;
  border-bottom: 1px solid var(--v2-chip-border);
  color: var(--v2-text-strong);
  font: 600 12px/1.3 system-ui, sans-serif;
  overflow-wrap: anywhere;
}
.v2-cin__label {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  width: 40%;
  overflow-wrap: anywhere;
  color: var(--v2-text-muted);
  font: 500 11px/1.2 system-ui, sans-serif;
}
.v2-cin__row[data-wide="1"] .v2-cin__label { width: auto; }
.v2-cin__req { color: #f87171; margin-left: 2px; }
.v2-cin__dot {
  flex: none;
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: var(--v2-chip-border);
}
.v2-cin__dot[data-kind="image"] { background: #60a5fa; }
.v2-cin__dot[data-kind="video"] { background: #f472b6; }
.v2-cin__dot[data-kind="audio"] { background: #34d399; }
.v2-cin__dot[data-kind="model"] { background: #fbbf24; }
.v2-cin__dot[data-kind="text"] { background: #a78bfa; }
.v2-cin__dot[data-kind="param"] { background: var(--v2-text-faint); }
.v2-cin__dot:not([data-wired="1"]):not([data-kind="param"]) { opacity: .45; }
.v2-cin__control { flex: 1; min-width: 0; }
.v2-cin__control :deep(button:not(.ctv-toggle)) {
  height: 26px;
  padding: 0 8px;
  font-size: 11px;
  border-radius: 8px;
  border-width: 1px;
  background: transparent;
  border-color: var(--v2-chip-border);
}
.v2-cin__control :deep(button:not(.ctv-toggle):hover) { background: var(--v2-hover-bg); }
.v2-cin__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.v2-cin__chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  max-width: 100%;
  height: 22px;
  padding: 0 8px;
  border-radius: 999px;
  border: 1px solid var(--v2-chip-border);
  background: var(--v2-chip-bg);
  color: var(--v2-text-muted);
  font: 500 10px/1 system-ui, sans-serif;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.v2-cin__chip[data-wired="1"] {
  border-color: var(--v2-accent-border);
  color: var(--v2-text-strong);
}
.v2-cin__linked {
  padding: 4px 8px;
  border: 1px dashed var(--v2-chip-border);
  border-radius: 8px;
}
.v2-cin__linkedtext {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  color: var(--v2-text-muted);
  font: 500 11px/1.4 system-ui, sans-serif;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.v2-cin__color { display: flex; align-items: center; gap: 6px; }
.v2-cin__color input[type="color"] {
  flex: none;
  width: 32px;
  height: 22px;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
}
.v2-cin__random {
  color: var(--v2-text-muted);
  font: 500 11px/26px system-ui, sans-serif;
}
</style>
