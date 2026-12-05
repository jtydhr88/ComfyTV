<template>
  <div v-if="nodeId">
    <button :class="['d3-nav-btn', { 'is-on': open }]" :title="t('d3i.title')" @click="open = true">
      <span v-if="busy" class="cr-spinner cr-spinner-sm" /><IconImport v-else />
    </button>
    <SceneImportDialog v-if="open" :node-id="nodeId" :on-close="close" />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

import { t } from '@/director3d/host/i18n'
import { icon } from '@/director3d/host/icons'
import { useSceneImport } from '@/director3d/import/run'
import SceneImportDialog from '@/director3d/import/SceneImportDialog.vue'
import { useDirector } from '@/director3d/store'

const IconImport = icon(18, ['rect', { x: 2.5, y: 4, width: 12, height: 11, rx: 2 }], 'M2.5 12.5l3.5-3 3 2.5 2-1.5 3.5 3', 'M16 2.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z')

const nodeId = useDirector((s) => s.nodeId)
const jobs = useSceneImport()
const busy = computed(() => (nodeId.value ? jobs.value[nodeId.value]?.busy : false))
const open = ref(false)
const close = () => { open.value = false }
</script>
