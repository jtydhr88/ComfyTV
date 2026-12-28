<script setup lang="ts">
import { SwitchRoot, SwitchThumb } from 'reka-ui'
import { useI18n } from 'vue-i18n'

import { subagentsOn } from '@agent/comfytv/subagents'

const { t } = useI18n()
</script>

<template>
  <label
    :class="[
      'ctv:mx-3 ctv:flex ctv:cursor-pointer ctv:items-center ctv:gap-2.5 ctv:rounded-lg ctv:border ctv:px-2.5 ctv:py-2',
      subagentsOn ? 'ctv:border-primary-background' : 'ctv:border-border-default',
    ]"
  >
    <span class="ctv:min-w-0 ctv:flex-1">
      <span class="ctv:block ctv:text-sm/5 ctv:font-medium ctv:text-base-foreground">{{ t('agentBar.subagents') }}</span>
      <span class="ctv:block ctv:text-xs/4 ctv:text-muted-foreground">{{ t('agentBar.subagentsHint') }}</span>
    </span>
    <SwitchRoot
      v-model="subagentsOn"
      :class="[
        'ctv:h-5 ctv:w-9 ctv:shrink-0 ctv:cursor-pointer ctv:rounded-full ctv:border-none ctv:p-0.5 ctv:transition-colors',
        subagentsOn ? 'ctv:bg-primary-background' : 'ctv:bg-interface-stroke',
      ]"
    >
      <SwitchThumb
        class="ctv:block ctv:size-4 ctv:rounded-full ctv:bg-white ctv:transition-transform ctv:data-[state=checked]:translate-x-4"
      />
    </SwitchRoot>
  </label>
</template>
