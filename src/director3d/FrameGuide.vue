<template>
  <div ref="box" class="d3-guide">
    <div v-if="at" class="d3-guide-mask" :style="hole" />
    <div v-if="at" class="d3-guide-frame" :style="at" />
    <div v-if="at && thirds" class="d3-guide-thirds" :style="at"><i /><i /><i /><i /></div>
    <button
      v-if="rect"
      :class="['d3-guide-toggle', { 'is-on': thirds }]"
      :style="{ left: `${rect.x + rect.width - 40}px`, top: `${rect.y + 8}px` }"
      :title="t('d3.thirds')"
      :aria-pressed="thirds"
      @click="thirds = !thirds"
    >
      <IconGrid :size="16" />
    </button>
  </div>
</template>

<script setup lang="ts">
import { useResizeObserver } from '@vueuse/core'
import { computed, ref } from 'vue'

import { t } from '@/director3d/host/i18n'
import { IconGrid } from '@/director3d/host/icons'
import { useDirector } from '@/director3d/store'
import { useTimeline } from '@/director3d/timelineState'

const box = ref<HTMLDivElement | null>(null)
const size = ref('')
const thirds = ref(false)
const engine = useDirector((s) => s.engine)
const view = useDirector((s) => s.view)
const playing = useTimeline((s) => s.playing)
const aspect = useDirector((s) => s.composition?.aspectRatio)

useResizeObserver(box, () => {
  const el = box.value
  if (el) size.value = `${el.clientWidth}x${el.clientHeight}`
})

const rect = computed(() => {
  void [size.value, view.value, playing.value, aspect.value]
  return engine.value?.guideRect()
})
const at = computed(() => rect.value && { left: `${rect.value.x}px`, top: `${rect.value.y}px`, width: `${rect.value.width}px`, height: `${rect.value.height}px` })
const hole = computed(() => {
  if (!at.value) return undefined
  const position = `0 0, ${at.value.left} ${at.value.top}`
  const maskSize = `100% 100%, ${at.value.width} ${at.value.height}`
  return { WebkitMaskPosition: position, WebkitMaskSize: maskSize, maskPosition: position, maskSize }
})
</script>
