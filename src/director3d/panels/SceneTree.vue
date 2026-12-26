<template>
  <div v-if="c && nodeId" class="d3-tree">
    <label class="d3-search">
      <input v-model="query" :placeholder="t('d3.search')">
      <IconSearch />
    </label>
    <div v-if="panorama" class="d3-tree-pano">
      <img :src="mediaSrc(panorama)">
      <button @click="removePanorama(nodeId)">{{ t('d3.unlinkPanorama') }}</button>
    </div>
    <div class="d3-tree-list">
      <div v-for="g in groups" :key="g.group.id">
        <div :class="['d3-tree-row is-group', { 'is-on': state.selected.includes(g.group.id) }]" @click="click($event, g.group.id)" @contextmenu="groupContext($event, g.group, g.members)">
          <button :class="['d3-tree-fold', { 'is-open': g.open }]" @click.stop="fold(g.group.id, g.open)">
            <IconChevron :size="12" />
          </button>
          <span class="d3-tree-icon"><IconGroup /></span>
          <TreeLabel :text="g.group.label" @rename="(label: string) => patchEntity({ kind: 'group', id: g.group.id }, { label })" />
          <TreeSwitches :list="g.members.filter((r) => r.kind !== 'emptyObject')" :pinned="false" />
        </div>
        <template v-if="g.open">
          <TreeRow v-for="r in (q ? g.shown : g.members)" :key="r.id" :row="r" :depth="1" :selected="state.selected.includes(r.id)" @pick="click" @menu="context" />
        </template>
      </div>
      <TreeRow v-for="r in loose" :key="r.id" :row="r" :selected="state.selected.includes(r.id)" @pick="click" @menu="context" />
      <div v-if="rows.length <= 1 && !c.characterGroups.length" class="d3-empty-hint">{{ t('d3.emptyScene') }}</div>
      <div v-if="q && !groups.length && !loose.length" class="d3-empty-hint">{{ t('d3.noSearchResults') }}</div>
    </div>
    <TreeMenu v-if="menu" :menu="menu" @close="menu = null" />
  </div>
</template>

<script setup lang="ts">
import { computed, h, ref } from 'vue'

import { t } from '@/director3d/host/i18n'
import { IconChevron, IconCube, IconSearch, type Icon } from '@/director3d/host/icons'
import { patchEntity, removePanorama, usePanorama } from '@/director3d/edit'
import { IconCameraSmall, IconCone, IconCylinder, IconEmpty, IconGroup, IconLight, IconPersonSmall, IconSphere, IconTorus } from '@/director3d/icons'
import type { EntityKind, Group } from '@/director3d/model'
import { expandGroups } from '@/director3d/selection'
import { useDirector } from '@/director3d/store'
import TreeLabel from '@/director3d/panels/TreeLabel.vue'
import TreeMenu from '@/director3d/panels/TreeMenu.vue'
import TreeRow from '@/director3d/panels/TreeRow.vue'
import type { Row, TreeMenuState } from '@/director3d/panels/treeRows'
import TreeSwitches from '@/director3d/panels/TreeSwitches.vue'
import { mediaSrc } from '@/utils/mediaSrc'

const IconCubeSmall: Icon = () => h(IconCube, { size: 14 })
const SHAPES: Record<string, Icon> = { mesh_sphere: IconSphere, mesh_cylinder: IconCylinder, mesh_torus: IconTorus, mesh_cone: IconCone }

const iconFor = (kind: EntityKind, asset = ''): Icon =>
  kind === 'character' ? IconPersonSmall
    : kind === 'camera' ? IconCameraSmall
    : kind === 'emptyObject' ? IconEmpty
    : asset.startsWith('light_') ? IconLight
    : SHAPES[asset] ?? IconCubeSmall

const state = useDirector()
const c = computed(() => state.value.composition)
const nodeId = computed(() => state.value.nodeId)
const query = ref('')
const closed = ref<Set<string>>(new Set())
const menu = ref<TreeMenuState | null>(null)

const q = computed(() => query.value.trim().toLowerCase())

const rows = computed<Row[]>(() => {
  const s = c.value
  if (!s) return []
  return [
    ...s.props.map((e) => ({ id: e.id, kind: 'prop' as const, label: e.label, icon: iconFor('prop', e.assetId), visible: e.visible, locked: e.locked })),
    ...s.cameras.map((e) => ({ id: e.id, kind: 'camera' as const, label: e.label, icon: iconFor('camera'), visible: e.visible, locked: e.locked })),
    ...s.emptyObjects.map((e) => ({ id: e.id, kind: 'emptyObject' as const, label: e.label, icon: iconFor('emptyObject'), visible: e.visible !== false, locked: !!e.locked })),
    ...s.characters.map((e) => ({ id: e.id, kind: 'character' as const, label: e.label, icon: iconFor('character'), visible: e.visible, locked: e.locked })),
  ]
})
const byId = computed(() => new Map(rows.value.map((r) => [r.id, r])))
const match = (r: Row) => !q.value || r.label.toLowerCase().includes(q.value)

const groups = computed(() => (c.value?.characterGroups ?? []).flatMap((group) => {
  const members = group.members.map((m) => byId.value.get(m.id)).filter((r): r is Row => !!r)
  const shown = members.filter(match)
  if (q.value && !shown.length && !group.label.toLowerCase().includes(q.value)) return []
  return [{ group, members, shown, open: !!q.value || !closed.value.has(group.id) }]
}))

const loose = computed(() => {
  const grouped = new Set((c.value?.characterGroups ?? []).flatMap((g) => g.members.map((m) => m.id)))
  return rows.value.filter((r) => !grouped.has(r.id) && match(r))
})

const panorama = usePanorama(() => c.value, () => nodeId.value)

function click(e: MouseEvent, id: string) {
  const { selected, select } = state.value
  if (e.shiftKey || e.ctrlKey || e.metaKey) select(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id])
  else select([id])
}

function context(e: MouseEvent, r: Row) {
  e.preventDefault()
  const { selected, select } = state.value
  const s = c.value!
  const chosen = expandGroups(s, selected).map((id) => byId.value.get(id)).filter((x): x is Row => !!x)
  const has = chosen.some((x) => x.id === r.id)
  const acted = chosen.length > 1 && has ? chosen : chosen.length && !has ? [...chosen, r] : [r]
  if (acted.length === 1) select([r.id])
  const holder = s.characterGroups.find((g) => acted.every((x) => g.members.some((m) => m.id === x.id)))
  menu.value = { x: e.clientX, y: e.clientY, rows: acted, canGroup: !holder && acted.length > 1, ungroupId: holder?.id }
}

function groupContext(e: MouseEvent, g: Group, members: Row[]) {
  e.preventDefault()
  state.value.select([g.id])
  menu.value = { x: e.clientX, y: e.clientY, rows: members, canGroup: false, ungroupId: g.id }
}

function fold(id: string, open: boolean) {
  const next = new Set(closed.value)
  if (open) next.add(id)
  else next.delete(id)
  closed.value = next
}
</script>
