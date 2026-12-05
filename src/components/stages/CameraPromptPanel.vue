<template>
  <div class="ctv:flex ctv:flex-col ctv:gap-3 ctv:mt-1 ctv:p-3 ctv:rounded-lg ctv:text-sm
              ctv:bg-interface-menu-surface ctv:text-base-foreground
              ctv:border ctv:border-border-default">
    <div class="ctv:grid ctv:grid-cols-4 ctv:gap-2">
      <CameraWheel v-model="camera" :label="$t('cameraPrompt.camera')" :options="cameraOptions" />
      <CameraWheel v-model="lens" :label="$t('cameraPrompt.lens')" :options="lensOptions" />
      <CameraWheel v-model="focal" :label="$t('cameraPrompt.focal')" :options="focalOptions" />
      <CameraWheel v-model="aperture" :label="$t('cameraPrompt.aperture')" :options="apertureOptions" />
    </div>

    <div v-if="compiled"
         class="ctv:py-1.5 ctv:px-2 ctv:rounded ctv:text-xs ctv:leading-snug ctv:font-mono
                ctv:bg-secondary-background ctv:text-muted-foreground ctv:break-words">
      {{ compiled }}
    </div>
    <div v-else class="ctv:text-xs ctv:italic ctv:text-muted-foreground/60">
      {{ $t('cameraPrompt.empty') }}
    </div>

    <div class="ctv:flex ctv:gap-1.5">
      <button
        type="button"
        :class="insertBtnClass"
        :disabled="!compiled"
        @click="$emit('insert', { camera, lens, focal, aperture })"
      >{{ $t('cameraPrompt.insert') }}</button>
      <button type="button" :class="clearBtnClass" @click="reset">{{ $t('cameraPrompt.clear') }}</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import type { CameraSelection } from '@/composables/stages/cameraControlCatalog'
import { useCameraPrompt } from '@/composables/stages/useCameraPrompt'

import CameraWheel from './CameraWheel.vue'

defineEmits<{ insert: [selection: CameraSelection] }>()

const {
  camera, lens, focal, aperture, compiled, reset,
  cameras, lenses, focalLengths, apertures,
} = useCameraPrompt()

const { t } = useI18n()

const NONE = { label: t('cameraPrompt.auto'), value: '' }
const cameraOptions = [NONE, ...cameras.map(c => ({ label: c.label, value: c.label }))]
const lensOptions = [NONE, ...lenses.map(l => ({ label: l.label, value: l.label }))]
const focalOptions = [NONE, ...focalLengths.map(f => ({ label: f.label, value: String(f.mm) }))]
const apertureOptions = [NONE, ...apertures.map(a => ({ label: a.label, value: a.f }))]

const BTN_BASE = 'ctv:inline-flex ctv:items-center ctv:justify-center ctv:h-7 ctv:px-3 ctv:rounded'
  + ' ctv:text-xs ctv:font-medium ctv:cursor-pointer ctv:border ctv:[font-family:inherit] ctv:transition-colors'
const insertBtnClass = BTN_BASE
  + ' ctv:bg-primary-background ctv:text-base-foreground ctv:border-transparent'
  + ' ctv:hover:bg-primary-background-hover ctv:disabled:opacity-40 ctv:disabled:cursor-not-allowed'
const clearBtnClass = BTN_BASE
  + ' ctv:bg-secondary-background ctv:text-muted-foreground ctv:border-border-default'
  + ' ctv:hover:bg-secondary-background-hover ctv:hover:text-base-foreground'
</script>
