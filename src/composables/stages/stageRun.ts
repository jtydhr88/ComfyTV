import { until } from '@vueuse/core'

import { useAgentConversationStore } from '@/agent/native/stores/agent/agentConversationStore'
import { cancelRemoteJob, remoteRun } from '@/api'
import { isAutoPickerEnabled } from '@/composables/stages/autoPicker'
import { CUSTOM_STAGE } from '@/composables/stages/mcpFilmCanvas'
import { outputHasLinks, spawnConsumingNode } from '@/composables/stages/spawnFollowUp'
import { ensureStageUid } from '@/composables/stages/stageIdentity'
import { buildRunPrompt } from '@/composables/stages/stagePromptBuild'
import { useRemotePreflight } from '@/composables/stages/useRemotePreflight'
import { missingNodesMessage } from '@/composables/stages/useWorkflowValidator'
import { cancelPrompt, promptInQueue } from '@/composables/stages/queueControl'
import { getStageMeta } from '@/composables/stages/stageMeta'
import { t } from '@/i18n'
import { app } from '@/lib/comfyApp'
import { useCustomIoStore } from '@/stores/customIoStore'
import { useExecutionStore } from '@/stores/executionStore'
import { useServerStore } from '@/stores/serverStore'
import {
  isPoolPickerKind,
  type StageKind,
  type StageState,
  type StageVariant,
  useStageStore,
} from '@/stores/stageStore'
import { registerJobOwner } from '@/utils/jobOwner'
import { extractRunError } from '@/utils/runError'
import { codedErrorText } from '@/utils/stageErrorText'
import { OUTPUT_SLOTS, type OutputKind, primaryOutput } from '@/v2/customIo'

type Store = ReturnType<typeof useStageStore>

const CUSTOM_PICKERS: Partial<Record<OutputKind, string>> = {
  image: 'ComfyTV.ImagePickerStage',
  images: 'ComfyTV.ImagePickerStage',
  video: 'ComfyTV.VideoPickerStage',
}

export interface StageRunController {
  onRunRequest: () => Promise<void>
  onCancelRequest: () => Promise<void>
  registerPreRun: (fn: () => unknown) => () => void
  dispose: () => void
}

export function createStageRun(opts: {
  node: any
  state: StageState
  store: Store
  kind: StageKind
  variant: StageVariant
  refresh: () => void
}): StageRunController {
  const { node, state, store, kind, variant, refresh } = opts
  const executionStore = useExecutionStore()

  let runningPromptId: string | null = null
  let runningJobId: string | null = null
  let watchdogTimer: ReturnType<typeof setTimeout> | null = null
  const clearWatchdog = () => {
    if (watchdogTimer) { clearTimeout(watchdogTimer); watchdogTimer = null }
  }

  const preRunHooks: Array<() => unknown> = []
  const registerPreRun = (fn: () => unknown) => {
    preRunHooks.push(fn)
    return () => {
      const i = preRunHooks.indexOf(fn)
      if (i >= 0) preRunHooks.splice(i, 1)
    }
  }

  const attachPicker = (cls: string, srcSlot = 0) => {
    const picker = spawnConsumingNode(node, cls, 'batch', srcSlot)
    if (picker && picker.size[0] < node.size[0]) picker.setSize([node.size[0], picker.size[1]])
  }

  const attachCustomPicker = async (label: string) => {
    const conversation = useAgentConversationStore()
    await until(() => conversation.isStreaming).toBe(false)
    const out = primaryOutput((await useCustomIoStore().load(label)).io)?.kind
    const picker = out && CUSTOM_PICKERS[out]
    if (!picker || !node.graph || node.outputs?.some((_: unknown, i: number) => outputHasLinks(node, i))) return
    attachPicker(picker, OUTPUT_SLOTS.indexOf(out))
  }

  const onRunRequest = async () => {
    if (state.running) return
    if (variant === 'loader') return
    const wfWidget = node.widgets?.find((w: any) => w.name === 'workflow')
    const wfOptions = wfWidget?.options?.values
    if (wfWidget && Array.isArray(wfOptions) && wfOptions.length === 0) {
      const wfKind = getStageMeta(node.comfyClass)?.workflow_kind ?? kind
      const message = t('stage.noWorkflowInstalled', { kind: wfKind })
      store.applyExecutionError(state, { message, type: 'no_workflow' })
      ;(app as any)?.extensionManager?.toast?.add?.({
        severity: 'warn', summary: message, life: 6000,
      })
      return
    }
    if (state.preparingWorkflow) {
      ;(app as any)?.extensionManager?.toast?.add?.({
        severity: 'warn',
        summary: t('stage.preparingWorkflow'),
        detail: t('stage.preparingWorkflowDetail'),
        life: 3000,
      })
      return
    }
    for (const fn of [...preRunHooks]) {
      try {
        await fn()
      } catch (e) {
        console.warn('[ComfyTV] pre-run hook failed, running anyway:', e)
      }
    }
    refresh()

    const tokenWidget = node.widgets?.find((w: any) => w.name === 'force_run_token')
    if (tokenWidget) tokenWidget.value = Date.now() & 0x7fffffff

    const autoPicker = isAutoPickerEnabled()
    if (
      autoPicker
      && node.comfyClass === 'ComfyTV.ImageStage'
      && !outputHasLinks(node, 0)
      && !outputHasLinks(node, 1)
    ) {
      attachPicker('ComfyTV.ImagePickerStage')
    }

    if (
      autoPicker
      && node.comfyClass === 'ComfyTV.ImageEditStage'
      && !outputHasLinks(node, 0)
    ) {
      attachPicker('ComfyTV.ImagePickerStage')
    }

    if (
      autoPicker
      && node.comfyClass === 'ComfyTV.VideoStage'
      && !outputHasLinks(node, 0)
    ) {
      attachPicker('ComfyTV.VideoPickerStage')
    }

    if (autoPicker && node.comfyClass === CUSTOM_STAGE) {
      void attachCustomPicker(String(wfWidget?.value ?? ''))
    }

    state.running = true
    try {
      const a = app as any
      const built = await buildRunPrompt(node, store)
      if (!built) {
        state.running = false
        return
      }
      const { pm, targetId, isBridgeIn, pid } = built

      const serverStore = useServerStore()
      const remoteServerId = serverStore.resolveSelection(
        (node as any).properties?.comfytv_server,
      )
      if (remoteServerId != null && !isBridgeIn) {
        const { ensureRemotePreflight } = useRemotePreflight()
        const cleared = await ensureRemotePreflight(
          remoteServerId,
          String(node.comfyClass || ''),
          (pm?.output?.[targetId]?.inputs ?? {}) as Record<string, unknown>,
        )
        if (!cleared) {
          state.running = false
          return
        }
        const resp = await remoteRun({
          server_id: remoteServerId,
          prompt: pm.output,
          target_node_id: targetId,
          project_id: pid,
          stage_uid: ensureStageUid(node),
        })
        runningJobId = resp.job_id
        executionStore.registerRemoteJob(targetId, resp.job_id)
        return
      }

      const missing = wfWidget && await missingNodesMessage(
        getStageMeta(node.comfyClass)?.workflow_kind ?? kind, String(wfWidget.value ?? ''))
      if (missing) {
        store.applyExecutionError(state, { message: missing, type: 'missing_nodes' })
        return
      }

      ;(pm as any).__comfytvOwnRun = true
      const queueResp = await a.api.queuePrompt(0, pm, {
        partialExecutionTargets: [targetId],
        previewMethod: a.extensionManager?.setting?.get?.('Comfy.Execution.PreviewMethod'),
      })
      runningPromptId = queueResp?.prompt_id ? String(queueResp.prompt_id) : null
      if (runningPromptId) registerJobOwner(a, runningPromptId)
    } catch (e) {
      console.error('[ComfyTV/stage] queuePrompt failed', e)
      const err = extractRunError(e, node.id)
      store.applyExecutionError(state, err)
      runningPromptId = null
      runningJobId = null
    }
  }

  const onCancelRequest = async () => {
    if (!state.running) return
    if (runningJobId) {
      try {
        await cancelRemoteJob(runningJobId)
      } catch (e) {
        console.error('[ComfyTV/stage] remote cancel failed', e)
      }
      return
    }
    const pid = runningPromptId
    if (!pid) {
      markDropped(t('error.cancelled'))
      return
    }
    try {
      const outcome = await cancelPrompt((app as any).api, pid)
      if (outcome !== 'interrupted' && outcome !== 'unknown') markDropped(t('error.cancelled'))
    } catch (e) {
      console.error('[ComfyTV/stage] cancel failed', e)
    }
  }

  const markDropped = (message: string) => {
    store.applyExecutionError(state, { message, type: 'Cancelled' })
    runningPromptId = null
    clearWatchdog()
  }

  const onProgress = (d: any) => {
    if (!d) return
    if (String(d.node) !== String(node.id)) return
    const prev = state.progress
    state.progress = {
      value: Number(d.value) || 0,
      max: Math.max(1, Number(d.max) || 1),
      text: prev?.text,
    }
  }
  const onProgressText = (d: any) => {
    if (!d) return
    if (String(d.nodeId ?? d.node) !== String(node.id)) return
    const prev = state.progress ?? { value: 0, max: 1 }
    state.progress = { ...prev, text: String(d.text || '') }
  }

  const onExecError = (d: any) => {
    if (!d) return
    const rawType = d.exception_type ? String(d.exception_type) : undefined
    const rawMsg = String(d.exception_message || d.message || 'execution failed')
    const traceback = Array.isArray(d.traceback) ? d.traceback.join('') : (d.traceback || undefined)
    const coded = d.comfytv_error ? codedErrorText(d.comfytv_error) : null
    const err = coded
      ? { message: coded, type: rawType, traceback: [rawMsg.trim(), traceback].filter(Boolean).join('\n') }
      : { message: rawMsg, type: rawType, traceback }
    store.applyExecutionError(state, err)
    runningPromptId = null
    clearWatchdog()
    console.warn(`[ComfyTV/stage] execution_error on node ${node.id}:`, err)
  }
  const onExecInterrupted = (d: any) => {
    if (!d) return
    store.applyExecutionError(state, {
      message: t('error.cancelled'),
      type: 'Cancelled',
    })
    runningPromptId = null
    clearWatchdog()
    console.warn(`[ComfyTV/stage] execution_interrupted on node ${node.id}`)
  }

  const onExecSuccess = (d: any) => {
    if (!d) return
    if (!runningPromptId || String(d.prompt_id) !== runningPromptId) return
    runningPromptId = null
    clearWatchdog()
    if (state.running) state.running = false
    store.setLivePreview(state, null)
  }

  const onStatus = async (d: any) => {
    const remaining = Number(d?.status?.exec_info?.queue_remaining ?? d?.exec_info?.queue_remaining)
    if (!Number.isFinite(remaining)) return
    if (!runningPromptId || !state.running || runningJobId) return
    if (watchdogTimer) return
    const pid = runningPromptId
    const queued = remaining === 0 ? false : await promptInQueue((app as any).api, pid)
    if (queued !== false) return
    if (runningPromptId !== pid || !state.running || watchdogTimer) return
    watchdogTimer = setTimeout(() => {
      watchdogTimer = null
      if (runningPromptId !== pid || !state.running) return
      if (remaining === 0) {
        console.warn(`[ComfyTV/stage] watchdog firing on node ${node.id} — queue empty but no execution_success/error for prompt ${pid}`)
        store.applyExecutionError(state, { message: t('error.workerDied'), type: 'WorkerDied' })
        runningPromptId = null
        return
      }
      console.warn(`[ComfyTV/stage] prompt ${pid} left the queue without running (node ${node.id})`)
      markDropped(t('error.droppedFromQueue'))
    }, 3000)
  }

  const onRemoteJob = (d: any) => {
    if (!d) return
    if (runningJobId && d.job_id && d.job_id !== runningJobId) return
    runningJobId = null
    if (d.status === 'done') {
      store.applyExecutedPayload(state, d.ui || {})
    } else if (d.status === 'cancelled') {
      store.applyExecutionError(state, {
        message: t('error.cancelled'),
        type: 'Cancelled',
      })
    } else if (d.status === 'error') {
      const raw = String(d.error || t('servers.job.failed'))
      const coded = d.code ? codedErrorText(d) : null
      store.applyExecutionError(state, coded
        ? { message: coded, type: 'RemoteError', traceback: raw }
        : { message: raw, type: 'RemoteError' })
    }
  }

  const onPreview = (blob: Blob) => {
    if (!state.running || runningJobId) return
    store.setLivePreview(state, URL.createObjectURL(blob))
  }

  const nodeRunHandlers = {
    getNodeId: () => (node.graph?.rootGraph === (app as any).rootGraph ? String(node.id) : ''),
    onProgress,
    onProgressText,
    onError: onExecError,
    onInterrupted: onExecInterrupted,
    onSuccess: onExecSuccess,
    onStatus,
    onRemoteJob,
    onPreview,
  }
  executionStore.registerNodeHandlers(nodeRunHandlers)

  if (variant !== 'loader' && !isPoolPickerKind(kind)) {
    const attemptRemoteRestore = (tries = 0) => {
      if (node.id != null && node.id >= 0) {
        void executionStore.remoteJobForNode(String(node.id)).then((jobId) => {
          if (jobId && !state.running) {
            runningJobId = jobId
            state.running = true
          }
        })
      } else if (tries < 20) {
        setTimeout(() => attemptRemoteRestore(tries + 1), 80)
      }
    }
    queueMicrotask(() => attemptRemoteRestore())
  }

  const dispose = () => {
    executionStore.unregisterNodeHandlers(nodeRunHandlers)
    clearWatchdog()
    store.setLivePreview(state, null)
  }

  return { onRunRequest, onCancelRequest, registerPreRun, dispose }
}
