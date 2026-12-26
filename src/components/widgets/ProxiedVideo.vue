<template>
  <video
    :src="mediaSrc(url ?? undefined)"
    data-ctv-media
    :class="{ 'ctv-alpha-checker': isAlphaSource }"
    @pointerenter="wake"
    @play="wake"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useProxiedVideoUrl } from '@/composables/widgets/useProxiedVideoUrl'
import { mediaSrc } from '@/utils/mediaSrc'

const props = defineProps<{
  src: string | null | undefined
}>()

const { url, wake } = useProxiedVideoUrl(
  computed(() => props.src ?? null),
  { autoBuild: true, lazy: true },
)

const isAlphaSource = computed(() =>
  /\.webm([?&#]|$)/i.test(props.src ?? '')
  || /filename=[^&]*\.webm/i.test(props.src ?? ''))
</script>
