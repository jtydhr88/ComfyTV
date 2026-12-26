import {
  addOptionEverywhere,
  comboOptionsVersion,
  loadFavoriteWorkflows,
  removeOptionEverywhere,
  setDefaultOptionInDefs,
} from '@/composables/stages/workflowCombo'
import { invalidateWorkflowInfo } from '@/composables/stages/useWorkflowValidator'
import { useCustomIoStore } from '@/stores/customIoStore'

export function applyWorkflowEvent(app: any, detail: any): boolean {
  const event = String(detail?.event ?? '')
  const kind = String(detail?.kind ?? '')
  const label = String(detail?.label ?? '')
  invalidateWorkflowInfo()
  if (event === 'exposed') {
    for (const l of detail?.labels ?? []) useCustomIoStore().refresh(String(l))
    return true
  }
  switch (event) {
    case 'import':
      if (!kind || !label) return false
      addOptionEverywhere(kind, label)
      break
    case 'rescan':
      for (const a of Array.isArray(detail?.added) ? detail.added : []) {
        if (a?.kind && a?.label) addOptionEverywhere(String(a.kind), String(a.label))
      }
      break
    case 'hidden':
      if (!kind || !label) return false
      if (detail?.hidden) removeOptionEverywhere(kind, label, false)
      else addOptionEverywhere(kind, label)
      break
    case 'unlink':
      if (!kind || !label) return false
      removeOptionEverywhere(kind, label)
      break
    case 'default':
      if (!kind) return false
      setDefaultOptionInDefs(kind, detail?.default && label ? label : null)
      break
    case 'favorite':
      if (!kind) return false
      break
    default:
      return false
  }
  void loadFavoriteWorkflows()
  void app?.refreshComboInNodes?.()?.then(() => { comboOptionsVersion.value++ })
  app?.graph?.setDirtyCanvas?.(true, true)
  return true
}

export function installWorkflowRegistrySync(app: any): boolean {
  if (!app || app.__comfytvWorkflowSyncInstalled) return false
  const api = app.api
  if (!api?.addEventListener) return false
  app.__comfytvWorkflowSyncInstalled = true
  void loadFavoriteWorkflows()
  api.addEventListener('comfytv-workflows', (event: any) => {
    applyWorkflowEvent(app, event?.detail ?? event)
  })
  return true
}
