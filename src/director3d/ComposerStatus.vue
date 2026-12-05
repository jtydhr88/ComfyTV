<template>
  <span v-if="done" class="d3t-status is-done" role="status"><IconCheck :size="14" />{{ t('d3t.taskDone') }}</span>
  <span v-else-if="running" class="d3t-status is-running">{{ progress(rows) }}</span>
  <span v-else class="d3t-status">{{ t('d3t.history') }}</span>
</template>

<script setup lang="ts">
import { progress, type Row } from '@/director3d/composer'
import { t } from '@/director3d/host/i18n'
import { IconCheck } from '@/director3d/host/icons'

defineProps<{ done: boolean; running: boolean; rows: Row[] }>()
</script>
