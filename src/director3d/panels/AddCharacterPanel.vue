<template>
  <div class="d3-list">
    <button class="d3-list-item" @click="uploadModel(true)"><IconUpload :size="16" /><span>{{ t('d3.localUpload') }}</span></button>
    <button v-for="b in BODIES" :key="b.id" class="d3-list-item" @click="addCharacterHere(b.id)"><IconPersonSmall :size="16" /><span>{{ t(`d3.body.${b.id}`) }}</span></button>
    <Crowd />
    <Fold id="geometry" :open="open" :label="t('d3.geometry')" @toggle="toggle">
      <template #icon><IconCube :size="16" /></template>
      <button class="d3-list-item" @click="uploadModel(false)"><IconUpload :size="14" /><span>{{ t('d3.uploadFile') }}</span></button>
      <button v-for="id in GEOMETRY_ASSETS" :key="id" class="d3-list-item" @click="addPropHere(id)"><IconCube :size="14" /><span>{{ t(`d3.prop.${id}`) }}</span></button>
      <button class="d3-list-item" @click="addEmptyHere()"><IconEmpty /><span>{{ t('d3.addEmpty') }}</span></button>
    </Fold>
    <Fold id="props" :open="open" :label="t('d3.props')" @toggle="toggle">
      <template #icon><IconProp :size="16" /></template>
      <button v-for="id in LIBRARY_ASSETS" :key="id" class="d3-list-item" @click="addPropHere(id)"><IconProp /><span>{{ t(`d3.prop.${id}`) }}</span></button>
      <button class="d3-list-item" @click="addImageBoard()"><IconImage :size="14" /><span>{{ t('d3.prop.image_board') }}</span></button>
    </Fold>
    <Fold id="lights" :open="open" :label="t('d3.lights')" @toggle="toggle">
      <template #icon><IconLight :size="16" /></template>
      <button v-for="id in LIGHT_ASSETS" :key="id" class="d3-list-item" @click="addLight(id)"><IconLight /><span>{{ t(`d3.prop.${id}`) }}</span></button>
    </Fold>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

import { t } from '@/director3d/host/i18n'
import { IconCube, IconUpload } from '@/director3d/host/icons'
import { addLight } from '@/director3d/commands'
import { addCharacterHere, addEmptyHere, addPropHere } from '@/director3d/edit'
import { IconEmpty, IconImage, IconLight, IconPersonSmall, IconProp } from '@/director3d/icons'
import { LIGHT_ASSETS } from '@/director3d/lighting'
import { addImageBoard, uploadModel } from '@/director3d/panels/AddPanels'
import Crowd from '@/director3d/panels/Crowd.vue'
import Fold from '@/director3d/panels/Fold.vue'
import { BODIES, GEOMETRY_ASSETS, LIBRARY_ASSETS } from '@/director3d/presets'

const open = ref<string | null>(null)

function toggle(id: string) {
  open.value = open.value === id ? null : id
}
</script>
