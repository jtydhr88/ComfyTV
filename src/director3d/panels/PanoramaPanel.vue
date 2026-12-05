<template>
  <div class="d3-list">
    <button class="d3-list-item" @click="upload"><IconUpload :size="16" /><span>{{ t('d3.localUpload') }}</span></button>
    <PanoramaSources />
  </div>
</template>

<script setup lang="ts">
import { chooseFile } from '@/director3d/host/files'
import { t } from '@/director3d/host/i18n'
import { IconUpload } from '@/director3d/host/icons'
import { uploadPanorama } from '@/director3d/canvas'
import PanoramaSources from '@/director3d/panels/PanoramaSources.vue'
import { useDirector } from '@/director3d/store'

const nodeId = useDirector((s) => s.nodeId)

async function upload() {
  const file = await chooseFile('image/*')
  if (!file || !nodeId.value) return
  useDirector.getState().notify(t('d3.uploading'))
  await uploadPanorama(nodeId.value, file)
  useDirector.getState().notify(t('d3.panoramaConnected'))
}
</script>
