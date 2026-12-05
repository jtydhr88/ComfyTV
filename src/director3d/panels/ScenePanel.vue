<template>
  <div class="d3m-tabs">
    <button :class="{ 'is-on': tab === 'edit' }" @click="tab = 'edit'">{{ t('d3m.scene.edit') }}</button>
    <button :class="{ 'is-on': tab === 'template' }" @click="tab = 'template'">{{ t('d3m.scene.template') }}</button>
  </div>
  <SceneTree v-if="tab === 'edit'" />
  <div v-else class="d3m-templates">
    <button v-for="id in TEMPLATES" :key="id" @click="apply(id)">
      <b>{{ t(`d3m.template.${id}`) }}</b>
      <span>{{ t(`d3m.template.${id}.desc`) }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

import { ask } from '@/director3d/host/ask'
import { t } from '@/director3d/host/i18n'
import { commit } from '@/director3d/edit'
import SceneTree from '@/director3d/panels/SceneTree.vue'
import { scene, useDirector } from '@/director3d/store'
import { applyTemplate, hasContent, TEMPLATES } from '@/director3d/templates'

const tab = ref<'edit' | 'template'>('edit')

async function apply(id: (typeof TEMPLATES)[number]) {
  if (hasContent(scene()) && !await ask({ title: t('d3m.template.replaceTitle'), message: t('d3m.template.replaceMessage', t(`d3m.template.${id}`)), confirm: t('d3m.template.replace'), danger: true })) return
  commit(applyTemplate(scene(), id, t('d3.cameraLabel', 1)))
  useDirector.getState().select([])
  tab.value = 'edit'
}
</script>
