<template>
  <template v-if="camera">
    <Tabs :value="tab === 'shots' || (tab === 'motion' && motion) ? tab : 'attrs'" :tabs="tabs" @change="(v: string) => openTab(camera!.id, v)" />
    <ShotsTab v-if="tab === 'shots'" />
    <MotionTab v-else-if="tab === 'motion' && motion" :target-id="camera.id" />
    <CameraAttrs v-else :camera="camera" />
  </template>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { t } from '@/director3d/host/i18n'
import MotionTab from '@/director3d/MotionTab.vue'
import { openTab, useMotionTab } from '@/director3d/motionTabs'
import CameraAttrs from '@/director3d/panels/CameraAttrs.vue'
import { Tabs } from '@/director3d/panels/fields'
import ShotsTab from '@/director3d/panels/ShotsTab.vue'
import { useDirector } from '@/director3d/store'

const props = defineProps<{ id: string }>()

const state = useDirector()
const camera = computed(() => state.value.composition?.cameras.find((e) => e.id === props.id))
const tab = computed(() => state.value.tab)
const motion = useMotionTab()

const tabs = computed(() => [{ id: 'attrs', label: t('d3.tabAttrs') }, ...(motion.value ? [{ id: 'motion', label: t('d3t.tabMotion') }] : []), { id: 'shots', label: t('d3.tabShots') }])
</script>
