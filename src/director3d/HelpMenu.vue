<template>
  <button ref="anchor" class="d3-nav-btn d3-help-btn" :title="t('d3.help')" @click="open = !open"><IconHelp :size="20" /></button>
  <Popover :anchor="anchor" :open="open" placement="top" class="d3-menu" @close="open = false">
    <button class="cr-menu-item" @click="show('keys')">{{ t('d3.shortcuts') }}</button>
    <button class="cr-menu-item" @click="show('guide')">{{ t('d3.guide') }}</button>
  </Popover>
  <div v-if="sheet === 'keys'" ref="mask" class="d3-keys-mask" tabindex="-1" @pointerdown="sheet = null" @keydown="key">
    <div class="d3-keys" role="dialog" :aria-label="t('d3.shortcuts')" :style="{ left: `${left}px` }" @pointerdown.stop>
      <h2>{{ t('d3.shortcuts') }}</h2>
      <div class="d3-keys-cols">
        <div v-for="(column, i) in COLUMNS" :key="i">
          <div v-for="[id, keys] in column" :key="id" class="d3-keys-row"><span>{{ t(`d3.key.${id}`) }}</span><span><kbd v-for="k in keys" :key="k">{{ k }}</kbd></span></div>
        </div>
      </div>
    </div>
  </div>
  <Teleport v-if="sheet === 'guide'" :to="portalTarget()">
    <div class="d3-sheet-mask d3-scope" @click="sheet = null">
      <div class="d3-sheet" @click.stop>
        <header><b>{{ t('d3.guide') }}</b><button @click="sheet = null"><IconClose :size="18" /></button></header>
        <div v-for="n in GUIDE" :key="n" class="d3-sheet-row d3-guide-row"><kbd>{{ n }}</kbd><span>{{ t(`d3.guide.${n}`) }}</span></div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'

import { t } from '@/director3d/host/i18n'
import { IconClose, IconHelp } from '@/director3d/host/icons'
import Popover from '@/director3d/host/Popover.vue'
import { portalTarget } from '@/director3d/host/popover'
import { useDirector } from '@/director3d/store'

const COLUMNS: [string, string[]][][] = [
  [['top', ['T']], ['reset', ['H']], ['move', ['V']], ['rotate', ['R']], ['scale', ['F']], ['fly', ['WASDQE']], ['applyView', ['C']]],
  [['front', ['Y']], ['snap', ['X']], ['group', ['Ctrl', 'G']], ['ungroup', ['Ctrl', 'Shift', 'D']], ['undo', ['Ctrl', 'Z']], ['delete', ['Del']]],
]
const GUIDE = [1, 2, 3, 4, 5, 6]

const anchor = ref<HTMLButtonElement | null>(null)
const mask = ref<HTMLDivElement | null>(null)
const open = ref(false)
const sheet = ref<'keys' | 'guide' | null>(null)
const navOpen = useDirector((s) => s.navOpen)
const left = computed(() => (navOpen.value ? 281 : 48) + 8)

async function show(s: 'keys' | 'guide') {
  sheet.value = s
  open.value = false
  await nextTick()
  mask.value?.focus()
}

function key(e: KeyboardEvent) {
  if (e.key !== 'Escape') return
  e.stopPropagation()
  sheet.value = null
}
</script>
