import { computed, onMounted, ref, type Ref } from 'vue'

import { t } from '@/i18n'
import { app, type LGraphNode } from '@/lib/comfyApp'
import { ensureStageUid } from '@/composables/stages/stageIdentity'
import { usePinnedBatchStore } from '@/stores/pinnedBatchStore'
import { useProjectStore } from '@/stores/projectStore'
import { batchImageUrls, toImagePoolJson, type StageState } from '@/stores/stageStore'
import { bindWidgetCallback, getWidget, writeWidget } from '@/utils/widget'

export function useStagePoolPin(
  getNode: () => LGraphNode | undefined,
  getState: () => StageState,
  isPicker: Ref<boolean>,
  poolCount: Ref<number>,
  poolContent: Ref<string | null | undefined>,
) {
  const hasAppendToggle = computed(() => isPicker.value && !!getWidget(getNode(), 'append_results'))
  const poolAppendOn = ref(true)
  const syncPoolAppend = () => {
    const w = getWidget(getNode(), 'append_results')
    poolAppendOn.value = !w || w.value !== false
  }
  onMounted(() => {
    syncPoolAppend()
    bindWidgetCallback(getNode(), 'append_results', syncPoolAppend)
  })
  function togglePoolAppend() {
    writeWidget(getNode(), 'append_results', !poolAppendOn.value)
    syncPoolAppend()
  }

  const pinnedBatchStore = usePinnedBatchStore()
  const projectStoreForPin = useProjectStore()

  const outputBatchPinnable = computed(() =>
    getState().outputType === 'COMFYTV_IMAGES'
    && batchImageUrls(toImagePoolJson(getState().output)).length > 0)

  const poolPinnable = computed(() =>
    poolCount.value > 0 && batchImageUrls(toImagePoolJson(poolContent.value)).length > 0)

  function pinBatch(content: string | null | undefined) {
    const node: any = getNode()
    const json = toImagePoolJson(content)
    const label = String(node?.title || node?.comfyClass || 'Stage').replace(/^ComfyTV\./, '')
    const entry = pinnedBatchStore.pin(projectStoreForPin.currentProjectId || '', {
      label: `${label} #${node?.id ?? '?'}`,
      sourceUid: node ? ensureStageUid(node) : null,
      batchJson: json,
    })
    ;(app as any)?.extensionManager?.toast?.add?.({
      severity: entry ? 'success' : 'warn',
      summary: entry
        ? t('imageRefs.pinnedToast', { n: entry.urls.length })
        : t('imageRefs.pinEmpty'),
      life: 3000,
    })
  }

  return { hasAppendToggle, poolAppendOn, togglePoolAppend, outputBatchPinnable, poolPinnable, pinBatch }
}
