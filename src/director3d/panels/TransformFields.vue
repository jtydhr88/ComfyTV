<template>
  <Vec3Field :label="t('d3.position')" :value="entity.position" :on-change="set('position')">
    <template v-if="!multi" #keyButton><KeyButton :id="entity.id" prop="position" /></template>
  </Vec3Field>
  <Vec3Field :label="t('d3.rotation')" :value="entity.rotation" :step="1" :on-change="set('rotation')">
    <template v-if="!multi" #keyButton><KeyButton :id="entity.id" prop="rotation" /></template>
  </Vec3Field>
  <div v-if="locked" class="d3m-hint">{{ t('d3t.yawLocked') }}</div>
  <Vec3Field :label="t('d3.scale')" :value="entity.scale" :step="0.05" :on-change="set('scale')">
    <template v-if="!multi" #keyButton><KeyButton :id="entity.id" prop="scale" /></template>
  </Vec3Field>
  <Field :label="t('d3.uniformScale')">
    <SliderRow :value="entity.uniformScale" :min="0.1" :max="10" :step="0.05" :digits="2" wide @change="uniform" />
  </Field>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { t } from '@/director3d/host/i18n'
import { patchSelected } from '@/director3d/edit'
import type { Character, Prop, Vec3 } from '@/director3d/model'
import { Field, SliderRow, Vec3Field } from '@/director3d/panels/fields'
import KeyButton from '@/director3d/panels/KeyButton.vue'
import { useShown } from '@/director3d/panels/shown'
import { yawLocked } from '@/director3d/pathView'
import { useDirector } from '@/director3d/store'

type Entity = Character | Prop

const props = defineProps<{ entity: Entity; kind: 'character' | 'prop' }>()

const shown = useShown()
const state = useDirector()

const entity = computed<Entity>(() => ((props.kind === 'character' ? shown.value.characters : shown.value.props) as Entity[]).find((e) => e.id === props.entity.id) ?? props.entity)
const multi = computed(() => state.value.selected.length > 1)
const locked = computed(() => !multi.value && !!state.value.composition && yawLocked(state.value.composition, props.entity.id))

const set = (key: 'position' | 'rotation' | 'scale') => (v: Vec3, transient: boolean) => {
  const from = entity.value[key]
  const d = { x: v.x - from.x, y: v.y - from.y, z: v.z - from.z }
  patchSelected<Entity>(props.kind, (e) => ({ [key]: key === 'scale' ? v : { x: e[key].x + d.x, y: e[key].y + d.y, z: e[key].z + d.z } }) as Partial<Entity>, transient)
}

const uniform = (v: number, transient: boolean) => patchSelected<Entity>(props.kind, () => ({ uniformScale: v }) as Partial<Entity>, transient)
</script>
