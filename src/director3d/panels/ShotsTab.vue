<template>
  <div class="d3-shots">
    <div class="d3-section-title">{{ t('d3.tabShots') }}<PreciseToggle /></div>
    <div v-if="!shot.length" class="d3-empty-hint">{{ t('d3.noShots') }}</div>
    <CameraShots v-for="camera in shot" :key="camera.id" :camera="camera" :title="t('d3.cameraShots', camera.label)" />
    <footer class="d3-shot-foot">
      <div class="d3-shot-clear">
        <div v-if="asking" class="d3-confirm-pop" role="alertdialog">
          <p>{{ t('d3.clearShotsConfirm') }}</p>
          <div>
            <button @click="asking = false">{{ t('d3c.cancel') }}</button>
            <button class="d3-danger" @click="clear">{{ t('d3.confirm') }}</button>
          </div>
        </div>
        <button :disabled="!shot.length" @click="asking = true">{{ t('d3.clearShots') }}</button>
      </div>
      <button class="d3-primary" :disabled="!shot.length" @click="shot.forEach((e) => sendShots(e.id, e.screenshots))">{{ t('d3.sendToCanvas') }}</button>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

import { t } from '@/director3d/host/i18n'
import { commit } from '@/director3d/edit'
import CameraShots from '@/director3d/panels/CameraShots.vue'
import { clearShots } from '@/director3d/panels/shotsEdit'
import PreciseToggle from '@/director3d/PreciseToggle.vue'
import { sendShots } from '@/director3d/shots'
import { scene, useDirector } from '@/director3d/store'

const composition = useDirector((s) => s.composition)
const asking = ref(false)
const shot = computed(() => (composition.value?.cameras ?? []).filter((e) => e.screenshots.length))

function clear() {
  commit(clearShots(scene()))
  asking.value = false
}
</script>
