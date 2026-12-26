<template>
  <div
    class="ctv-asset-card ctv:relative ctv:flex ctv:flex-col ctv:gap-2 ctv:overflow-hidden ctv:rounded-lg ctv:p-2
           ctv:cursor-grab ctv:select-none ctv:transition-colors ctv:duration-200
           ctv:hover:bg-secondary-background-hover/60"
    :class="selected && 'ctv:bg-secondary-background-selected ctv:ring-2 ctv:ring-primary-background ctv:ring-inset'"
    draggable="true"
  >
    <div class="ctv:relative ctv:aspect-square ctv:overflow-hidden ctv:rounded-lg ctv:bg-secondary-background">
      <div
        v-if="asset.media_type === 'video'"
        :title="tooltip"
        class="ctv:absolute ctv:inset-0 ctv:bg-black"
        @mouseenter="videoHover = true"
        @mouseleave="videoHover = false"
      >
        <video
          v-if="videoHover"
          :src="mediaSrc(proxiedUrl ?? undefined)"
          autoplay
          muted
          playsinline
          class="ctv-asset-thumb ctv:absolute ctv:inset-0 ctv:size-full ctv:object-cover"
          @canplay="hoverAutoplay"
        />
        <ThumbImg
          v-else
          :src="asset.payload_url"
          :thumb-max="THUMB_CELL"
          :alt="asset.name"
          loading="lazy"
          class="ctv-asset-thumb ctv:absolute ctv:inset-0 ctv:size-full ctv:object-cover"
        />
      </div>
      <div
        v-else-if="asset.media_type === 'audio'"
        :title="tooltip"
        class="ctv:absolute ctv:inset-0 ctv:flex ctv:items-center ctv:justify-center ctv:text-muted-foreground"
      >
        <button
          type="button"
          class="ctv:flex ctv:size-12 ctv:items-center ctv:justify-center ctv:cursor-pointer ctv:appearance-none
                 ctv:rounded-full ctv:border-none ctv:shadow-sm ctv:bg-black/55 ctv:text-white/90 ctv:hover:bg-black/75"
          :title="audioPlaying ? $t('assets.card.pausePreview') : $t('assets.card.playPreview')"
          @click.stop="toggleAudio(asset.payload_url)"
          @pointerdown.stop
        >
          <IconPause v-if="audioPlaying" class="ctv:size-5" />
          <IconPlay v-else class="ctv:size-5 ctv:ml-0.5" />
        </button>
      </div>
      <div
        v-else-if="asset.media_type === 'text'"
        :title="tooltip"
        class="ctv:absolute ctv:inset-0 ctv:flex ctv:items-center ctv:justify-center ctv:text-muted-foreground"
      >
        <IconFileText class="ctv:size-8" />
      </div>
      <div
        v-else-if="asset.media_type === 'model'"
        :title="tooltip"
        class="ctv:absolute ctv:inset-0"
      >
        <ModelThumb :src="asset.payload_url" :alt="asset.name">
          <IconBox class="ctv:size-8" />
        </ModelThumb>
      </div>
      <ThumbImg
        v-else
        :src="assetPreviewUrl(asset)"
        :thumb-max="THUMB_CELL"
        :alt="asset.name"
        :title="tooltip"
        loading="lazy"
        class="ctv-asset-thumb ctv:absolute ctv:inset-0 ctv:size-full ctv:object-cover"
      />

      <span
        v-if="asset.media_type === 'video' || asset.media_type === 'audio'"
        class="ctv:absolute ctv:bottom-1.5 ctv:left-1.5 ctv:flex ctv:items-center ctv:justify-center ctv:size-5 ctv:rounded
               ctv:bg-black/65 ctv:text-white/90 ctv:pointer-events-none"
      >
        <IconPlay v-if="asset.media_type === 'video'" class="ctv:size-3" />
        <IconVolume2 v-else class="ctv:size-3" />
      </span>

      <span
        v-if="asset.file_missing"
        class="ctv:absolute ctv:top-1.5 ctv:right-1.5 ctv:px-1 ctv:py-px ctv:rounded-sm ctv:text-3xs ctv:font-semibold ctv:tracking-wide
               ctv:bg-destructive-background ctv:text-white ctv:pointer-events-none"
      >{{ $t('assets.card.fileMissing') }}</span>

      <span
        v-if="isProxy"
        class="ctv:absolute ctv:bottom-1.5 ctv:right-1.5 ctv:px-1 ctv:py-px ctv:rounded-sm ctv:text-3xs ctv:font-semibold ctv:tracking-wide
               ctv:bg-black/65 ctv:text-warning-background ctv:pointer-events-none"
      >PROXY</span>
      <span
        v-else-if="building"
        class="ctv:absolute ctv:bottom-1.5 ctv:right-1.5 ctv:px-1 ctv:py-px ctv:rounded-sm ctv:text-3xs ctv:font-semibold ctv:tracking-wide
               ctv:bg-black/65 ctv:text-muted-foreground ctv:pointer-events-none"
      >PROXY {{ pct }}%</span>
      <button
        v-else-if="canProxy"
        type="button"
        class="ctv:absolute ctv:bottom-1.5 ctv:right-1.5 ctv:px-1 ctv:py-px ctv:rounded-sm ctv:text-3xs ctv:font-semibold ctv:tracking-wide
               ctv:cursor-pointer ctv:border ctv:border-warning-background/60 ctv:bg-black/65 ctv:text-warning-background
               ctv:hover:bg-warning-background/25"
        :title="$t('fx.makeProxyHint')"
        @click.stop="requestProxy"
        @pointerdown.stop
      >{{ $t('fx.makeProxy') }}</button>

      <button
        v-if="selectable"
        class="ctv:absolute ctv:top-2 ctv:left-2 ctv:flex ctv:size-6 ctv:items-center ctv:justify-center ctv:cursor-pointer ctv:appearance-none
               ctv:rounded-md ctv:border-none ctv:shadow-sm ctv:bg-white/90 ctv:text-black/80 ctv:hover:bg-white"
        :class="selected && 'ctv:text-primary-background'"
        @click.stop="emit('toggle-select', $event)"
        @pointerdown.stop
      >
        <IconSquareCheck v-if="selected" class="ctv:size-4" />
        <IconSquare v-else class="ctv:size-4" />
      </button>
      <div v-else class="ctv-asset-actions ctv:absolute ctv:top-2 ctv:left-2 ctv:flex ctv:gap-1">
        <button
          class="ctv:flex ctv:size-6 ctv:items-center ctv:justify-center ctv:cursor-pointer ctv:appearance-none
                 ctv:rounded-md ctv:border-none ctv:shadow-sm ctv:bg-white/90 ctv:text-black/80 ctv:hover:bg-white"
          :title="$t('assets.card.more')"
          @click.stop="emit('open-menu', $event)"
        >
          <IconEllipsis class="ctv:size-4" />
        </button>
        <button
          v-if="asset.media_type === 'image'"
          class="ctv:flex ctv:size-6 ctv:items-center ctv:justify-center ctv:cursor-pointer ctv:appearance-none
                 ctv:rounded-md ctv:border-none ctv:shadow-sm ctv:bg-white/90 ctv:text-black/80 ctv:hover:bg-white"
          :title="$t('stage.action.viewFull')"
          @click.stop="emit('view-full')"
        >
          <IconMaximize class="ctv:size-4" />
        </button>
      </div>
    </div>

    <div class="ctv:flex ctv:min-w-0 ctv:flex-col ctv:gap-1">
      <span
        class="ctv:line-clamp-2 ctv:break-all ctv:text-xs ctv:leading-tight ctv:text-base-foreground"
        :title="tooltip"
      >{{ asset.name || '—' }}</span>
      <div v-if="meta" class="ctv:text-2xs ctv:leading-none ctv:text-muted-foreground">{{ meta }}</div>
      <div v-if="categoryNames.length" class="ctv:flex ctv:flex-wrap ctv:gap-0.5">
        <span
          v-for="name in categoryNames"
          :key="name"
          class="ctv:max-w-full ctv:truncate ctv:py-0 ctv:px-1 ctv:rounded ctv:text-3xs ctv:bg-base-foreground/10 ctv:text-muted-foreground"
        >{{ name }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import IconBox from '~icons/lucide/box'
import { assetPreviewUrl } from '@/utils/assetMedia'
import { THUMB_CELL } from '@/utils/thumbUrl'
import { mediaSrc } from '@/utils/mediaSrc'
import IconEllipsis from '~icons/lucide/ellipsis'
import IconFileText from '~icons/lucide/file-text'
import IconMaximize from '~icons/lucide/maximize-2'
import IconPause from '~icons/lucide/pause'
import IconPlay from '~icons/lucide/play'
import IconSquare from '~icons/lucide/square'
import IconSquareCheck from '~icons/lucide/square-check'
import IconVolume2 from '~icons/lucide/volume-2'

import type { Asset } from '@/api/schemas'
import ModelThumb from '@/components/widgets/ModelThumb.vue'
import ThumbImg from '@/components/widgets/ThumbImg.vue'
import { useAudioPreview } from '@/composables/sidebar/useAudioPreview'
import { useProxiedVideoUrl } from '@/composables/widgets/useProxiedVideoUrl'

const props = defineProps<{
  asset: Asset
  meta: string
  categoryNames: string[]
  tooltip: string
  selectable?: boolean
  selected?: boolean
}>()

const { playingUrl, toggle: toggleAudio } = useAudioPreview()
const audioPlaying = computed(() => playingUrl.value === props.asset.payload_url)

const videoSrc = computed(() =>
  props.asset.media_type === 'video' ? props.asset.payload_url : null)
const {
  url: proxiedUrl, isProxy, canProxy, building, pct, requestProxy,
} = useProxiedVideoUrl(videoSrc)

const emit = defineEmits<{
  'open-menu': [e: MouseEvent]
  'view-full': []
  'toggle-select': [e: MouseEvent]
}>()

const videoHover = ref(false)

function hoverAutoplay(e: Event) {
  void (e.currentTarget as HTMLVideoElement).play().catch(() => {})
}
</script>

<style scoped>
.ctv-asset-thumb {
  transition: transform 0.2s ease;
}
.ctv-asset-card:hover .ctv-asset-thumb {
  transform: scale(1.05);
}

.ctv-asset-actions {
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.15s ease;
}
.ctv-asset-card:hover .ctv-asset-actions,
.ctv-asset-card:focus-within .ctv-asset-actions {
  opacity: 1;
  pointer-events: auto;
}

@media (hover: none), (pointer: coarse) {
  .ctv-asset-actions {
    opacity: 1;
    pointer-events: auto;
  }
  .ctv-asset-card:hover .ctv-asset-thumb {
    transform: none;
  }
}
</style>
