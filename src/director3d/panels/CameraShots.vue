<template>
  <section class="d3-shot-group">
    <div v-if="title" class="d3-shot-group-title">{{ title }}</div>
    <div class="d3-shot-grid">
      <figure v-for="s in camera.screenshots" :key="s.id" class="d3-shot">
        <img :src="mediaSrc(s.imageUrl)" @click="full = { title: name(s), url: s.imageUrl }">
        <div class="d3-shot-acts">
          <button :title="t('d3.sendToCanvas')" :aria-label="t('d3.sendShot', name(s))" @click="sendShots(camera.id, [s])"><IconSend /></button>
          <button :title="t('d3g.toImage')" :aria-label="t('d3g.toImage')" @click="generate(s, false)"><IconImage :size="14" /></button>
          <button :title="t('d3g.toVideo')" :aria-label="t('d3g.toVideo')" @click="generate(s, true)"><IconVideo :size="14" /></button>
          <button :title="t('d3.delete')" @click="commit(removeShot(scene(), camera.id, s.id))"><IconTrash :size="14" /></button>
          <button :title="t('d3m.shot.fullscreen')" :aria-label="t('d3m.shot.fullscreenView', name(s))" @click="full = { title: name(s), url: s.imageUrl }"><IconFullscreen /></button>
        </div>
        <figcaption>{{ name(s) }}</figcaption>
      </figure>
    </div>
    <ShotPreview v-if="full" :title="full.title" :url="full.url" @close="full = null" />
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'

import { t } from '@/director3d/host/i18n'
import { IconImage, IconTrash, IconVideo } from '@/director3d/host/icons'
import { shotToGeneration } from '@/director3d/commands'
import { commit } from '@/director3d/edit'
import { IconFullscreen, IconSend } from '@/director3d/icons'
import type { Camera, Screenshot } from '@/director3d/model'
import ShotPreview from '@/director3d/panels/ShotPreview.vue'
import { removeShot } from '@/director3d/panels/shotsEdit'
import { sendShots } from '@/director3d/shots'
import { scene } from '@/director3d/store'
import { mediaSrc } from '@/utils/mediaSrc'

const props = defineProps<{ camera: Camera; title?: string }>()

const full = ref<{ title: string; url: string } | null>(null)
const name = (s: Screenshot) => `${props.camera.label}-${s.label}`
const generate = (s: Screenshot, video: boolean) => void shotToGeneration(props.camera.id, s.id, video ? 'video' : 'image')
</script>
