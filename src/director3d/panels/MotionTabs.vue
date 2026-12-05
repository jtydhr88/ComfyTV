<template>
  <slot v-if="!motion" />
  <template v-else>
    <Tabs :value="tab === 'motion' ? 'motion' : 'attrs'" :tabs="[{ id: 'attrs', label: t('d3.tabAttrs') }, { id: 'motion', label: t('d3t.tabMotion') }]" @change="(v: string) => openTab(id, v)" />
    <MotionTab v-if="tab === 'motion'" :target-id="id" />
    <slot v-else />
  </template>
</template>

<script setup lang="ts">
import { t } from '@/director3d/host/i18n'
import MotionTab from '@/director3d/MotionTab.vue'
import { openTab, useMotionTab } from '@/director3d/motionTabs'
import { Tabs } from '@/director3d/panels/fields'
import { useDirector } from '@/director3d/store'

defineProps<{ id: string }>()

const tab = useDirector((s) => s.tab)
const motion = useMotionTab()
</script>
