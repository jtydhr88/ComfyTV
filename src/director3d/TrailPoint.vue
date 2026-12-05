<template>
  <Field :label="t('d3t.pointAnchorType', index + 1)">
    <div class="d3t-chips">
      <button v-for="m in ANCHOR_MODES" :key="m" :class="{ 'is-on': m === 'vertex' }" @click="toPath(m)">{{ t(`d3t.anchor.${m}`) }}</button>
    </div>
  </Field>
</template>

<script setup lang="ts">
import { t } from '@/director3d/host/i18n'
import type { Composition } from '@/director3d/model'
import { Field } from '@/director3d/panels/fields'
import { patchPath, pathFromKeys } from '@/director3d/pathBind'
import { ANCHOR_MODES, bezierPointsOf, setAnchorMode, type AnchorMode } from '@/director3d/paths'
import { pickPath } from '@/director3d/picked'
import { useDirector } from '@/director3d/store'
import type { TrackRef } from '@/director3d/trackEdit'

const props = defineProps<{ c: Composition; track: TrackRef; index: number }>()

function toPath(mode: AnchorMode) {
  const made = pathFromKeys(props.c, props.track.track.targetId, t(`d3t.autoPath.${props.track.kind}`))
  const path = made.animation.motionPaths.at(-1)!
  useDirector.getState().commit(patchPath(made, { ...path, bezierPoints: setAnchorMode(bezierPointsOf(path), props.index, mode) }))
  pickPath(path.id, props.index)
}
</script>
