<template>
  <Teleport :to="portalTarget()">
    <div class="d3m-preview-mask d3-scope" role="dialog" aria-modal="true" :aria-label="title" @click="onClose()">
      <div ref="box" class="d3m-preview" @click.stop>
        <header>
          <b>{{ title }}</b>
          <button :title="t(fullscreen ? 'd3m.shot.exitFullscreen' : 'd3m.shot.fullscreen')" @click="toggle"><IconFullscreen /></button>
          <button :aria-label="t('d3m.shot.close')" @click="onClose()"><IconClose :size="16" /></button>
        </header>
        <div class="d3m-preview-body"><img :src="mediaSrc(url)" :alt="title"></div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { useEventListener } from '@vueuse/core'
import { ref } from 'vue'

import { t } from '@/director3d/host/i18n'
import { IconClose } from '@/director3d/host/icons'
import { portalTarget } from '@/director3d/host/popover'
import { IconFullscreen } from '@/director3d/icons'
import { mediaSrc } from '@/utils/mediaSrc'

defineProps<{ title: string; url: string; onClose: () => void }>()

const box = ref<HTMLDivElement | null>(null)
const fullscreen = ref(false)

useEventListener(box, 'fullscreenchange', () => {
  fullscreen.value = document.fullscreenElement === box.value
})

const toggle = () => (fullscreen.value ? document.exitFullscreen() : box.value!.requestFullscreen())
</script>
