import { useLocalStorage } from '@vueuse/core'
import { effectScope } from 'vue'

export const subagentsOn = effectScope(true).run(() =>
  useLocalStorage('ComfyTV.Agent.Subagents', false, { listenToStorageChanges: false }))!
