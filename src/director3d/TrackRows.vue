<template>
  <div v-for="{ row, open, isSel, all, clips, props: lanes } in view" :key="row.key" class="d3t-group">
    <div :class="['d3t-row', 'd3t-track', { 'is-selected': isSel }]">
      <div class="d3t-label" :style="{ width: `${LABEL_W}px` }" @click="select([row.targetId])">
        <button v-if="row.props.length" class="d3t-chev" @click.stop="toggle(row.key)"><IconChevron v-if="open" :size="10" /><IconChevronRight v-else :size="10" /></button>
        <span v-else class="d3t-chev" />
        <span class="d3t-name">{{ row.name }}</span>
        <DrawMenu :target-id="row.targetId" :composition="composition" :commit="commit" />
      </div>
      <div class="d3t-lane" :style="{ width: `${width}px` }" @pointerdown="select([row.targetId])">
        <TrackRange v-if="row.ref" :composition="composition" :track="row.ref" :pps="pps" :commit="commit" />
        <template v-for="m in clips" :key="m.id">
          <div v-if="(m.end - m.start) * pps > 0.5" class="d3t-span" :style="{ left: `${m.start * pps}px`, width: `${Math.max(1, (m.end - m.start) * pps)}px` }" />
        </template>
        <template v-if="!open">
          <TrackKey v-for="k in all" :key="k" :track="row.ref!" :prop="null" :time="k" v-bind="keyProps" />
        </template>
      </div>
    </div>
    <template v-if="open">
      <div v-for="{ prop, held, times, here, segs } in lanes" :key="prop" class="d3t-row d3t-prop">
        <div class="d3t-label" :style="{ width: `${LABEL_W}px` }" @contextmenu.prevent="openMenu(row, prop, $event)">
          <span class="d3t-prop-name">{{ t(`d3t.prop.${prop}`) }}</span>
          <span v-if="!held" class="d3t-keynav">
            <button :aria-label="t('d3t.prevKey')" @click="jump(row, prop, -1)"><IconPrev /></button>
            <button :class="{ 'is-on': here }" :aria-label="t(here ? 'd3t.removeKey' : 'd3t.addKey')" @click="toggleKey(row, prop)">
              <IconDiamond :size="12" :filled="here" />
            </button>
            <button :aria-label="t('d3t.nextKey')" @click="jump(row, prop, 1)"><IconNext /></button>
          </span>
          <span class="d3t-value">{{ held ?? valueOf(row.ref, prop, time) }}</span>
        </div>
        <div class="d3t-lane" :style="{ width: `${width}px` }" @pointerdown="select([row.targetId])">
          <div v-for="s in segs" :key="`seg-${s.b}`" :class="['d3t-seg', { 'is-open': s.on }]" :style="{ left: `${s.a * pps}px`, width: `${(s.b - s.a) * pps}px` }">
            <button :class="['d3t-seg-curve', { 'is-on': s.on || isSel }]" :title="t('d3t.editCurve')" :aria-label="t('d3t.editCurve')" @pointerdown.stop @click="openCurve(row, prop, [s.a, s.b])">
              <CurveGlyph :curve="segmentCurve(row.ref!, prop, [s.a, s.b])" />
            </button>
          </div>
          <TrackKey v-for="k in times" :key="k" :track="row.ref!" :prop="prop" :time="k" v-bind="keyProps" />
        </div>
      </div>
    </template>
  </div>
  <MenuMask v-if="menu" :on-close="closeMenu">
    <PointMenu class="d3t-menu" :x="menu.x" :y="menu.y">
      <button class="is-danger" @click="removeProperty">{{ t('d3t.deleteProperty') }}</button>
    </PointMenu>
  </MenuMask>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import { t } from '@/director3d/host/i18n'
import { IconChevron, IconChevronRight } from '@/director3d/host/icons'
import PointMenu from '@/director3d/host/PointMenu.vue'
import { segmentCurve } from '@/director3d/curveEdit'
import CurveGlyph from '@/director3d/CurveGlyph.vue'
import DrawMenu from '@/director3d/DrawMenu.vue'
import MenuMask from '@/director3d/MenuMask.vue'
import type { CharacterTrack, Composition, TrackProperty } from '@/director3d/model'
import { sameTime } from '@/director3d/timeline'
import { IconDiamond, IconNext, IconPrev } from '@/director3d/timelineIcons'
import { LABEL_W, PROPS, rowsOf, valueOf, type Row } from '@/director3d/timelineRows'
import { useTimeline } from '@/director3d/timelineState'
import { deleteKey, deleteProperty, keyTimes, setKey, trackFor } from '@/director3d/trackEdit'
import TrackKey from '@/director3d/TrackKey.vue'
import TrackRange from '@/director3d/TrackRange.vue'

const props = defineProps<{
  composition: Composition
  pps: number
  selected: string[]
  commit: (next: Composition, transient?: boolean) => void
  select: (ids: string[]) => void
  seek: (time: number) => void
}>()

const SEGMENT_MIN_PX = 36

const time = useTimeline((s) => s.time)
const expanded = useTimeline((s) => s.expanded)
const curve = useTimeline((s) => s.curve)
const set = useTimeline.getState().set
const menu = ref<{ row: Row; prop: TrackProperty; x: number; y: number } | null>(null)

const width = computed(() => props.composition.animation.duration * props.pps)
const rows = computed(() => rowsOf(props.composition))
const focus = computed(() => rows.value.find((r) => r.targetId === props.selected[0]))
const focusKey = computed(() => (focus.value?.props.length ? focus.value.key : null))
const keyProps = computed(() => ({ composition: props.composition, pps: props.pps, commit: props.commit, select: props.select, seek: props.seek }))

const isOpen = (row: Row, prop: TrackProperty, a: number, b: number) =>
  curve.value?.trackId === row.ref!.track.id && curve.value.prop === prop && sameTime(curve.value.span[0], a) && sameTime(curve.value.span[1], b)

const view = computed(() => rows.value.map((row) => {
  const track = row.ref
  return {
    row,
    open: expanded.value.includes(row.key) && row.props.length > 0,
    isSel: props.selected.includes(row.targetId),
    all: track ? [...new Set(PROPS[track.kind].filter((p) => !row.held[p]).flatMap((p) => keyTimes(track, p)))].sort((a, b) => a - b) : [],
    clips: track?.kind === 'character' ? (track.track as CharacterTrack).motionClips : [],
    props: row.props.map((prop) => {
      const held = row.held[prop]
      const times = track && !held ? keyTimes(track, prop) : []
      const segs = times.slice(1).flatMap((b, i) => ((b - times[i]) * props.pps < SEGMENT_MIN_PX ? [] : [{ a: times[i], b, on: isOpen(row, prop, times[i], b) }]))
      return { prop, held, times, here: times.some((k) => sameTime(k, time.value)), segs }
    }),
  }
}))

let opened: string | null = null

watch([() => focus.value?.key, focusKey], () => {
  if (!focus.value) opened = null
  if (!focusKey.value || opened === focusKey.value) return
  opened = focusKey.value
  const { expanded: now, set: put } = useTimeline.getState()
  if (!now.includes(opened)) put({ expanded: [...now, opened] })
}, { immediate: true })

const toggle = (key: string) => set({ expanded: expanded.value.includes(key) ? expanded.value.filter((k) => k !== key) : [...expanded.value, key] })

function toggleKey(row: Row, prop: TrackProperty) {
  const c = props.composition
  const at = row.ref ? keyTimes(row.ref, prop).find((k) => sameTime(k, time.value)) : undefined
  const next = at !== undefined ? deleteKey(c, row.ref!, prop, at) : setKey(c, row.targetId, [prop], time.value, t('d3t.mainCamera'))
  props.commit(next)
  const trackId = trackFor(next.animation, row.targetId)?.track.id
  set({ picked: at === undefined && trackId ? { kind: 'key', trackId, prop, time: time.value } : null })
}

function openCurve(row: Row, prop: TrackProperty, span: [number, number]) {
  const same = isOpen(row, prop, span[0], span[1])
  props.select([row.targetId])
  set({ curve: same ? null : { trackId: row.ref!.track.id, prop, span } })
}

function jump(row: Row, prop: TrackProperty, dir: 1 | -1) {
  const times = row.ref ? keyTimes(row.ref, prop) : []
  const next = dir > 0 ? times.find((k) => k > time.value + 1e-3) : [...times].reverse().find((k) => k < time.value - 1e-3)
  if (next !== undefined) props.seek(next)
}

function openMenu(row: Row, prop: TrackProperty, e: MouseEvent) {
  if (row.ref) menu.value = { row, prop, x: e.clientX, y: e.clientY }
}

const closeMenu = () => { menu.value = null }

function removeProperty() {
  const { row, prop } = menu.value!
  props.commit(deleteProperty(props.composition, row.ref!, prop))
  set({ picked: null })
  menu.value = null
}
</script>
