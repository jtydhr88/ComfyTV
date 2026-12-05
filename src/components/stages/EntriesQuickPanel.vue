<template>
  <div class="ctv:flex ctv:flex-col ctv:gap-2 ctv:min-h-0 ctv:mt-1 ctv:p-3 ctv:rounded-lg ctv:text-sm
              ctv:bg-interface-menu-surface ctv:text-base-foreground
              ctv:border ctv:border-border-default">
    <div v-if="allRows.length === 0"
         class="ctv:py-2 ctv:text-center ctv:italic ctv:text-muted-foreground">
      {{ $t('promptEntries.empty') }}
    </div>
    <div v-else class="ctv:relative">
      <i class="pi pi-search ctv:absolute ctv:left-2.5 ctv:top-1/2 ctv:-translate-y-1/2 ctv:text-xs
                ctv:text-muted-foreground ctv:pointer-events-none" />
      <input
        v-model="query"
        type="text"
        :placeholder="$t('promptEntries.searchPlaceholder')"
        class="ctv:w-full ctv:h-8 ctv:box-border ctv:pl-8 ctv:pr-2 ctv:rounded ctv:text-sm ctv:[font-family:inherit]
               ctv:bg-secondary-background ctv:border ctv:border-border-subtle ctv:text-base-foreground
               ctv:placeholder:text-muted-foreground ctv:focus-visible:outline-none ctv:focus:border-border-default"
        @keydown.stop
      />
    </div>
    <TagFilterChips v-model="filter" :chips="chips" :total="allRows.length" />
    <div v-if="allRows.length > 0 && rows.length === 0"
         class="ctv:py-2 ctv:text-center ctv:italic ctv:text-muted-foreground">
      {{ $t('promptEntries.noMatch') }}
    </div>
    <div class="ctv-scroll-thin ctv:min-h-0 ctv:max-h-[360px] ctv:overflow-y-auto ctv:grid ctv:grid-cols-2 ctv:gap-2 ctv:pr-1">
      <button
        v-for="entry in rows"
        :key="entry.id"
        type="button"
        class="ctv:flex ctv:flex-col ctv:gap-1 ctv:min-w-0 ctv:p-2 ctv:cursor-pointer ctv:rounded-md ctv:border ctv:border-transparent
               ctv:text-left ctv:[font-family:inherit] ctv:text-base-foreground ctv:transition-colors
               ctv:bg-secondary-background ctv:hover:bg-secondary-background-hover ctv:hover:border-primary-background/50"
        :title="entry.content"
        @click="$emit('insert', entry)"
      >
        <span class="ctv:flex ctv:items-center ctv:gap-1.5 ctv:min-w-0">
          <span class="ctv:font-mono ctv:text-xs ctv:overflow-hidden ctv:text-ellipsis ctv:whitespace-nowrap">
            <i v-if="entry.kind === 'prompt'"
               class="pi pi-file-import ctv:text-xs ctv:mr-1 ctv:text-primary-background" />@{{ entry.label }}</span>
          <span v-if="entry.kind === 'prompt'"
                class="ctv:shrink-0 ctv:py-0 ctv:px-1 ctv:rounded ctv:text-2xs
                       ctv:bg-primary-background/15 ctv:text-primary-background">
            {{ $t('mention.promptBadge') }}
          </span>
        </span>
        <span class="ctv:text-xs ctv:leading-snug ctv:text-muted-foreground ctv:break-words ctv:line-clamp-3">
          {{ entry.content }}
        </span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

import type { Entry } from '@/api/schemas'
import TagFilterChips from '@/components/sidebar/TagFilterChips.vue'
import { useItemTags } from '@/composables/sidebar/useItemTags'
import { useEntryStore } from '@/stores/entryStore'
import { useProjectStore } from '@/stores/projectStore'

defineEmits<{
  insert: [entry: Entry]
}>()

const entryStore = useEntryStore()
const projectStore = useProjectStore()

const query = ref('')

const allRows = computed<Entry[]>(() =>
  entryStore.list(projectStore.currentProjectId || ''),
)

const { chips, filter, matches } = useItemTags('entry', () => allRows.value)

const rows = computed<Entry[]>(() => {
  const tagged = allRows.value.filter(matches)
  const q = query.value.trim().toLowerCase()
  if (!q) return tagged
  return tagged.filter(e =>
    e.label.toLowerCase().includes(q) || e.content.toLowerCase().includes(q),
  )
})
</script>
