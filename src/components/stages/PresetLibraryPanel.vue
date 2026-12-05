<template>
  <div class="ctv:flex ctv:flex-col ctv:gap-2 ctv:min-h-0 ctv:mt-1 ctv:p-3 ctv:rounded-lg ctv:text-sm
              ctv:bg-interface-menu-surface ctv:text-base-foreground
              ctv:border ctv:border-border-default">
    <div v-if="searchPlaceholder" class="ctv:relative">
      <i class="pi pi-search ctv:absolute ctv:left-2.5 ctv:top-1/2 ctv:-translate-y-1/2 ctv:text-xs
                ctv:text-muted-foreground ctv:pointer-events-none" />
      <input
        v-model="query"
        type="text"
        :placeholder="searchPlaceholder"
        class="ctv:w-full ctv:h-8 ctv:box-border ctv:pl-8 ctv:pr-2 ctv:rounded ctv:text-sm ctv:[font-family:inherit]
               ctv:bg-secondary-background ctv:border ctv:border-border-subtle ctv:text-base-foreground
               ctv:placeholder:text-muted-foreground ctv:focus-visible:outline-none ctv:focus:border-border-default"
        @keydown.stop
      />
    </div>
    <div v-if="!sections" class="ctv:flex ctv:gap-1.5">
      <button
        v-for="g in groups"
        :key="g.key"
        type="button"
        :class="[TAB, g.key === tab
          ? 'ctv:border-base-foreground ctv:text-base-foreground'
          : 'ctv:border-border-default ctv:text-muted-foreground ctv:hover:text-base-foreground']"
        @click="tab = g.key"
      >{{ $t(g.key) }}</button>
    </div>
    <div class="ctv-scroll-thin ctv:min-h-24 ctv:max-h-[420px] ctv:overflow-y-auto ctv:flex ctv:flex-col ctv:gap-3 ctv:pr-1">
      <section v-for="g in shown" :key="g.key" class="ctv:flex ctv:flex-col ctv:shrink-0 ctv:gap-1.5">
        <span v-if="sections" class="ctv:text-xs ctv:text-muted-foreground">{{ $t(g.key) }}</span>
        <div class="ctv:grid ctv:gap-2" :style="{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }">
          <button
            v-for="m in g.modules"
            :key="m.id"
            type="button"
            :class="[CARD, isActive(m)
              ? 'ctv:border-primary-background ctv:bg-primary-background/15'
              : 'ctv:border-transparent ctv:bg-secondary-background ctv:hover:bg-secondary-background-hover']"
            :aria-pressed="isActive(m)"
            @click="$emit('apply', m)"
            @pointerenter="hover = m"
            @focus="hover = m"
          >
            <span v-if="presetPreview(m)" class="ctv:block ctv:aspect-video ctv:overflow-hidden ctv:rounded ctv:bg-interface-panel-surface">
              <img :src="presetPreview(m)" loading="lazy" draggable="false" class="ctv:size-full ctv:object-cover" />
            </span>
            <span class="ctv:px-1 ctv:text-left ctv:text-xs ctv:overflow-hidden ctv:text-ellipsis ctv:whitespace-nowrap">
              {{ label(m) }}
            </span>
            <span v-if="!presetPreview(m)" class="ctv:px-1 ctv:text-left ctv:text-xs ctv:leading-snug ctv:text-muted-foreground">
              {{ m.body }}
            </span>
          </button>
        </div>
      </section>
      <div v-if="shown.length === 0" class="ctv:py-6 ctv:text-center ctv:text-xs ctv:text-muted-foreground">
        {{ emptyText }}
      </div>
    </div>
    <div v-if="hover" class="ctv:pt-2 ctv:border-t ctv:border-border-subtle ctv:text-xs ctv:leading-snug ctv:text-muted-foreground">
      <b class="ctv:mr-2 ctv:text-base-foreground">{{ label(hover) }}</b>{{ describe(hover) }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import { presetDescKey, presetPreview } from '@/composables/stages/promptModules/presetLibrary'
import type { PromptModule } from '@/composables/stages/promptModules/types'
import { panelGroups } from '@/composables/stages/usePromptModules'

const props = withDefaults(defineProps<{
  modules: PromptModule[]
  isActive: (m: PromptModule) => boolean
  columns?: number
  sections?: boolean
  searchPlaceholder?: string
  emptyText?: string
}>(), { columns: 2, sections: false, searchPlaceholder: '', emptyText: '' })

defineEmits<{ apply: [module: PromptModule] }>()

const { t } = useI18n()

const label = (m: PromptModule) => (m.labelKey ? t(m.labelKey) : m.label ?? '')
const describe = (m: PromptModule) => (presetDescKey(m) ? t(presetDescKey(m)) : m.body)

const groups = computed(() => panelGroups(props.modules))
const tab = ref(groups.value[0]?.key ?? '')
const query = ref('')
const hover = ref<PromptModule | null>(null)

const shown = computed(() => {
  const q = query.value.trim().toLowerCase()
  return groups.value
    .filter(g => props.sections || g.key === tab.value)
    .map(g => ({
      key: g.key,
      modules: q ? g.modules.filter(m => label(m).toLowerCase().includes(q) || m.body.toLowerCase().includes(q)) : g.modules,
    }))
    .filter(g => g.modules.length)
})

const TAB = 'ctv:inline-flex ctv:items-center ctv:h-7 ctv:px-3 ctv:cursor-pointer ctv:rounded-full ctv:border'
  + ' ctv:bg-transparent ctv:text-xs ctv:[font-family:inherit] ctv:transition-colors'
const CARD = 'ctv:flex ctv:flex-col ctv:gap-1.5 ctv:p-1 ctv:pb-1.5 ctv:cursor-pointer ctv:rounded-md ctv:border'
  + ' ctv:text-base-foreground ctv:[font-family:inherit] ctv:transition-colors'
</script>
