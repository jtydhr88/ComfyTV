<template>
  <button :class="{ 'is-pinned': !visible }" :title="t(visible ? 'd3.hide' : 'd3.show')" @click.stop="setAll(list, 'visible', !visible)">
    <IconEye v-if="visible" :size="14" /><IconEyeOff v-else :size="14" />
  </button>
  <button :class="{ 'is-pinned': locked && pinned }" :title="t(locked ? 'd3.unlock' : 'd3.lock')" @click.stop="setAll(list, 'locked', !locked)">
    <IconLock v-if="locked" /><IconUnlock v-else />
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { t } from '@/director3d/host/i18n'
import { IconEye, IconEyeOff } from '@/director3d/host/icons'
import { IconLock, IconUnlock } from '@/director3d/icons'
import { setAll, type Row } from '@/director3d/panels/treeRows'

const props = defineProps<{ list: Row[]; pinned: boolean }>()

const visible = computed(() => props.list.every((r) => r.visible))
const locked = computed(() => props.list.length > 0 && props.list.every((r) => r.locked))
</script>
