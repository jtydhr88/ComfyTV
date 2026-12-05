<template>
  <SegmentCurvePanel v-if="composition && curve" />
  <aside v-else-if="composition" class="d3-right">
    <header class="d3-right-head">{{ title }}</header>
    <div class="d3-right-body">
      <EnvPanel v-if="!first || !entity" />
      <CharacterPanel v-else-if="first.kind === 'character'" :character="(entity as Character)" :multi="people" />
      <MotionTabs v-else-if="first.kind === 'prop'" :id="first.id"><PropPanel :prop="(entity as Prop)" /></MotionTabs>
      <div v-else-if="first.kind === 'emptyObject'" class="d3-props">
        <Field :label="t('d3.name')"><TextField :value="label" @change="rename" /></Field>
        <Vec3Field :label="t('d3.position')" :value="(entity as EmptyObject).position" @change="(position: Vec3, transient: boolean) => patchEntity(first!, { position }, transient)" />
      </div>
      <CameraPanel v-else-if="first.kind === 'camera'" :id="first.id" />
      <MotionTabs v-else :id="first.id">
        <div class="d3-props">
          <Field :label="t('d3.name')"><TextField :value="label" @change="rename" /></Field>
        </div>
      </MotionTabs>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { t } from '@/director3d/host/i18n'
import { patchEntity } from '@/director3d/edit'
import { isLight } from '@/director3d/lighting'
import { entityOf, findEntity, type Character, type EmptyObject, type EntityRef, type Prop, type Vec3 } from '@/director3d/model'
import CameraPanel from '@/director3d/panels/CameraPanel.vue'
import CharacterPanel from '@/director3d/panels/CharacterPanel.vue'
import EnvPanel from '@/director3d/panels/EnvPanel.vue'
import { Field, TextField, Vec3Field } from '@/director3d/panels/fields'
import MotionTabs from '@/director3d/panels/MotionTabs.vue'
import PropPanel from '@/director3d/panels/PropPanel.vue'
import SegmentCurvePanel from '@/director3d/SegmentCurvePanel.vue'
import { useDirector } from '@/director3d/store'
import { useTimeline } from '@/director3d/timelineState'

const TITLES = { character: 'd3.titleCharacter', prop: 'd3.titleProp', camera: 'd3.titleCamera', emptyObject: 'd3.titleEmpty', group: 'd3.titleGroup' }

const composition = useDirector((s) => s.composition)
const selected = useDirector((s) => s.selected)
const curve = useTimeline((s) => s.open && !!s.curve)

const refs = computed(() => (composition.value ? selected.value.map((id) => findEntity(composition.value!, id)).filter((r): r is EntityRef => !!r) : []))
const first = computed(() => refs.value[refs.value.length - 1] as EntityRef | undefined)
const entity = computed(() => (first.value && composition.value ? entityOf(composition.value, first.value) : undefined))
const people = computed(() => refs.value.filter((r) => r.kind === 'character').length)
const title = computed(() => (!first.value || !entity.value ? t('d3.titleScene')
  : first.value.kind === 'character' && people.value > 1 ? t('d3.titleCharacters', people.value)
  : t(first.value.kind === 'prop' && isLight((entity.value as Prop).assetId) ? 'd3.titleLight' : TITLES[first.value.kind])))

const label = computed(() => (entity.value as { label: string } | undefined)?.label ?? '')

const rename = (label: string) => patchEntity(first.value!, { label })
</script>
