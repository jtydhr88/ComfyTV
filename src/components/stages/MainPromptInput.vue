<template>
  <div v-if="widget" ref="rootEl" class="ctv:relative ctv:pt-1 ctv:px-2 ctv:pb-1">
    <div
      v-if="upstreamTexts.length"
      class="ctv:mb-1 ctv:px-2 ctv:py-1 ctv:box-border ctv:rounded
             ctv:bg-primary-background/10 ctv:border ctv:border-dashed ctv:border-primary-background/40
             ctv:text-2xs ctv:leading-snug"
      :title="upstreamTextPreview"
    >
      <div class="ctv:flex ctv:items-center ctv:gap-1 ctv:text-primary-background ctv:font-medium">
        <i class="pi pi-link ctv:text-2xs" />
        <span>{{ $t('promptUpstream.connected', { n: upstreamTexts.length }) }}</span>
      </div>
      <div class="ctv:text-muted-foreground ctv:whitespace-pre-wrap ctv:break-words ctv:line-clamp-2">{{ upstreamTextPreview }}</div>
    </div>
    <EditorContent :editor="editor" class="comfytv-prompt-editor" />
    <div class="ctv:flex ctv:flex-wrap ctv:gap-1.5 ctv:mt-1.5">
      <ComfyTVPopover v-model:open="helperOpen" width="420px">
        <template #trigger>
          <PromptToolButton icon="pi-sparkles" :label="$t('promptTools.helper')" :title="$t('promptHelper.open')" :active="helperOpen" />
        </template>
        <PromptHelperPanel :groups="helper.groups" :is-active="helper.isActive" @apply="helper.apply" />
      </ComfyTVPopover>
      <ComfyTVPopover v-model:open="looksOpen" width="640px">
        <template #trigger>
          <PromptToolButton icon="pi-palette" :label="$t('promptTools.looks')" :title="$t('promptLooks.open')" :active="looksOpen" />
        </template>
        <PresetLibraryPanel :modules="LOOK_MODULES" :is-active="helper.isActive" :columns="4" sections @apply="onLook" />
      </ComfyTVPopover>
      <ComfyTVPopover v-model:open="movesOpen" width="460px">
        <template #trigger>
          <PromptToolButton icon="pi-video" :label="$t('promptTools.moves')" :title="$t('promptMoves.open')" :active="movesOpen" />
        </template>
        <PresetLibraryPanel
          :modules="MOVE_MODULES"
          :is-active="helper.isActive"
          :search-placeholder="$t('promptMoves.search')"
          :empty-text="$t('promptMoves.empty')"
          @apply="helper.apply"
        />
      </ComfyTVPopover>
      <ComfyTVPopover v-model:open="cameraOpen" width="560px">
        <template #trigger>
          <PromptToolButton icon="pi-camera" :label="$t('promptTools.camera')" :title="$t('cameraPrompt.open')" :active="cameraOpen" />
        </template>
        <CameraPromptPanel @insert="onCameraInsert" />
      </ComfyTVPopover>
      <PromptToolButton icon="pi-at" :label="$t('promptTools.parse')" :title="$t('mention.parse')" @click="onParseMentions" />
      <ComfyTVPopover v-model:open="saveOpen" width="340px" @update:open="onSaveToggle">
        <template #trigger>
          <PromptToolButton icon="pi-bookmark" :label="$t('promptTools.save')" :title="$t('promptSave.open')" :active="saveOpen" />
        </template>
        <div class="ctv:p-3 ctv:flex ctv:flex-col ctv:gap-2
                    ctv:bg-interface-menu-surface ctv:border ctv:border-border-default ctv:rounded-lg">
          <span class="ctv:text-xs ctv:leading-snug ctv:text-muted-foreground">{{ $t('promptSave.hint') }}</span>
          <input
            v-model="saveLabel"
            class="ctv:h-8 ctv:box-border ctv:px-2 ctv:rounded ctv:text-sm ctv:[font-family:inherit]
                   ctv:bg-interface-panel-surface ctv:border ctv:border-border-subtle ctv:text-base-foreground
                   ctv:placeholder:text-muted-foreground ctv:focus-visible:outline-none ctv:focus:border-border-default"
            :placeholder="$t('promptSave.labelPlaceholder')"
            @keydown.stop
            @keydown.enter.prevent="onSavePrompt"
            @keydown.escape="saveOpen = false"
          />
          <span v-if="saveError" class="ctv:text-xs ctv:text-destructive-background">{{ saveError }}</span>
          <div class="ctv:flex ctv:justify-end ctv:gap-1.5">
            <button :class="saveBtnClass" :disabled="!canSavePrompt" @click="onSavePrompt">
              {{ $t('promptSave.save') }}
            </button>
          </div>
        </div>
      </ComfyTVPopover>
      <ComfyTVPopover v-model:open="entriesOpen" width="520px">
        <template #trigger>
          <PromptToolButton icon="pi-book" :label="$t('promptTools.entries')" :title="$t('promptEntries.open')" :active="entriesOpen" />
        </template>
        <EntriesQuickPanel @insert="onEntryInsert" />
      </ComfyTVPopover>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import { EditorContent } from '@tiptap/vue-3'
import 'tippy.js/dist/tippy.css'

import type { Entry } from '@/api/schemas'
import type { CameraSelection } from '@/composables/stages/cameraControlCatalog'
import { CAMERA_BUILDER } from '@/composables/stages/promptModules/builders'
import { LOOK_MODULES, MOVE_MODULES, pickLook } from '@/composables/stages/promptModules/presetLibrary'
import type { PromptModule } from '@/composables/stages/promptModules/types'
import { nonSlotMentionLabels, normalizeMentionText } from '@/composables/stages/imageSlotMentions'
import { inlineContentFromText, upstreamTextInputs, useMainPromptInput } from '@/composables/stages/useMainPromptInput'
import { usePromptModules } from '@/composables/stages/usePromptModules'
import { useEntryStore } from '@/stores/entryStore'
import { useProjectStore } from '@/stores/projectStore'
import { isValidLabel } from '@/utils/labelRegex'
import type { LGraphNode } from '@/lib/comfyApp'

import ComfyTVPopover from '@/components/widgets/ComfyTVPopover.vue'

import CameraPromptPanel from './CameraPromptPanel.vue'
import EntriesQuickPanel from './EntriesQuickPanel.vue'
import MentionList from './MentionList.vue'
import PresetLibraryPanel from './PresetLibraryPanel.vue'
import PromptHelperPanel from './PromptHelperPanel.vue'
import PromptToolButton from './PromptToolButton.vue'

const props = defineProps<{ node?: LGraphNode }>()

const { t } = useI18n()

const rootEl = ref<HTMLElement | null>(null)

const { widget, editor, promptText, applyPromptText, stageState } = useMainPromptInput(
  () => props.node,
  MentionList,
)

const upstreamTexts = computed(() => upstreamTextInputs(stageState.value?.inputs))
const upstreamTextPreview = computed(() =>
  upstreamTexts.value
    .map(i => String(i.content ?? '').trim() || t('promptUpstream.pending'))
    .join('\n'))

const helperOpen = ref(false)
const helper = usePromptModules(() => promptText.value, applyPromptText)

const looksOpen = ref(false)
function onLook(m: PromptModule) {
  applyPromptText(pickLook(promptText.value, m))
}

const movesOpen = ref(false)

const cameraOpen = ref(false)
function onCameraInsert(selection: CameraSelection) {
  helper.apply(CAMERA_BUILDER, selection as Record<string, string>)
}

const entriesOpen = ref(false)
function onEntryInsert(entry: Entry) {
  const ed = editor.value
  if (!ed) return
  const content = entry.kind === 'prompt'
    ? inlineContentFromText(normalizeMentionText(entry.content))
    : [
        { type: 'mention', attrs: { id: entry.label, label: entry.label } },
        { type: 'text', text: ' ' },
      ]
  ed.chain().focus().insertContent(content).run()
}

function onParseMentions() {
  applyPromptText(normalizeMentionText(promptText.value))
}

const entryStore = useEntryStore()
const projectStore = useProjectStore()

const saveOpen = ref(false)
const saveLabel = ref('')
const saveDone = ref(false)

const saveError = computed(() => {
  if (saveDone.value) return ''
  const bad = nonSlotMentionLabels(normalizeMentionText(promptText.value))
  if (bad.length) {
    return t('promptSave.entryRefsError', { tokens: bad.map(l => `@${l}`).join(' ') })
  }
  if (saveLabel.value && !isValidLabel(saveLabel.value)) return t('entries.labelError')
  return ''
})

const canSavePrompt = computed(() =>
  !!promptText.value.trim()
  && isValidLabel(saveLabel.value)
  && nonSlotMentionLabels(normalizeMentionText(promptText.value)).length === 0,
)

function onSaveToggle(open: boolean) {
  saveDone.value = false
  if (open) saveLabel.value = ''
}

async function onSavePrompt() {
  if (!canSavePrompt.value) return
  const row = await entryStore.upsert(projectStore.currentProjectId || '', {
    kind: 'prompt',
    label: saveLabel.value,
    content: normalizeMentionText(promptText.value).trim(),
  })
  if (row) {
    saveDone.value = true
    saveOpen.value = false
  }
}

const saveBtnClass = 'ctv:inline-flex ctv:items-center ctv:justify-center ctv:gap-1 ctv:cursor-pointer'
  + ' ctv:h-7 ctv:rounded ctv:px-3 ctv:text-xs ctv:font-medium ctv:border-none ctv:transition-colors'
  + ' ctv:bg-primary-background ctv:text-base-foreground ctv:hover:bg-primary-background-hover'
  + ' ctv:disabled:pointer-events-none ctv:disabled:opacity-50'
</script>

<style>
.comfytv-prompt-prosemirror {
  scrollbar-width: thin;
  scrollbar-color: rgba(255, 255, 255, 0.35) transparent;
}
.comfytv-prompt-prosemirror::-webkit-scrollbar {
  width: 10px;
}
.comfytv-prompt-prosemirror::-webkit-scrollbar-track {
  background: transparent;
}
.comfytv-prompt-prosemirror::-webkit-scrollbar-thumb {
  background-color: rgba(255, 255, 255, 0.35);
  border-radius: 5px;
  border: 2px solid transparent;
  background-clip: content-box;
}
.comfytv-prompt-prosemirror:hover::-webkit-scrollbar-thumb {
  background-color: rgba(255, 255, 255, 0.55);
}

.tippy-box[data-theme~='comfytv-transparent'] {
  background: transparent;
  box-shadow: none;
}
.tippy-box[data-theme~='comfytv-transparent'] > .tippy-content { padding: 0; }

.tippy-box[data-theme~='comfytv-tooltip'] {
  background: var(--interface-menu-surface, #1a1a1a);
  border: 1px solid var(--border-default, #3a3a3a);
  color: var(--base-foreground, #e0e0e0);
  font-size: 11px;
  line-height: 1.45;
  border-radius: 4px;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.4);
}
.tippy-box[data-theme~='comfytv-tooltip'] > .tippy-content {
  padding: 6px 8px;
  white-space: pre-wrap;
  word-break: break-word;
}
.tippy-box[data-theme~='comfytv-tooltip'][data-placement^='top']    > .tippy-arrow::before { border-top-color: var(--border-default, #3a3a3a); }
.tippy-box[data-theme~='comfytv-tooltip'][data-placement^='bottom'] > .tippy-arrow::before { border-bottom-color: var(--border-default, #3a3a3a); }
.tippy-box[data-theme~='comfytv-tooltip'][data-placement^='left']   > .tippy-arrow::before { border-left-color: var(--border-default, #3a3a3a); }
.tippy-box[data-theme~='comfytv-tooltip'][data-placement^='right']  > .tippy-arrow::before { border-right-color: var(--border-default, #3a3a3a); }
</style>

<style scoped>
.comfytv-prompt-editor :deep(p) { margin: 0; }
.comfytv-prompt-editor :deep(p.is-editor-empty:first-child::before) {
  content: attr(data-placeholder);
  color: var(--muted-foreground, #888);
  opacity: 0.65;
  float: left;
  height: 0;
  pointer-events: none;
}
</style>
