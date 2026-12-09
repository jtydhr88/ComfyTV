import { defineStore } from 'pinia'
import { reactive, ref } from 'vue'
import { autoProxyOutput } from '@/composables/widgets/useProxiedVideoUrl'
import { OUTPUT_SLOTS, parseMultiOutputs } from '@/v2/customIo'

export type StageKind =
  | 'text'
  | 'image'
  | 'video'
  | 'audio'
  | 'panorama'
  | 'storyboard'
  | 'image-batch'
  | 'image-picker'
  | 'audio-picker'
  | 'video-picker'
  | 'timeline'
  | 'model'
  | 'material'
  | 'custom'

export const POOL_PICKER_KINDS = ['image-picker', 'audio-picker', 'video-picker'] as const
export type PoolPickerKind = (typeof POOL_PICKER_KINDS)[number]

export function isPoolPickerKind(kind: string): kind is PoolPickerKind {
  return (POOL_PICKER_KINDS as readonly string[]).includes(kind)
}

export interface ImagePickContext {
  index: string
  label?: string
  prompt?: string
  imageUrl?: string
  mediaType?: string
}

export type StageVariant = 'generator' | 'loader' | 'transform'

export type TypedValueType =
  | 'COMFYTV_TEXT'
  | 'COMFYTV_IMAGE'
  | 'COMFYTV_VIDEO'
  | 'COMFYTV_AUDIO'
  | 'COMFYTV_PANORAMA'
  | 'COMFYTV_STORYBOARD'
  | 'COMFYTV_IMAGES'
  | 'COMFYTV_TIMELINE'
  | 'COMFYTV_MODEL'
  | 'COMFYTV_MATERIAL'
  | 'COMFYTV_FXSPEC'

export type InputSource = 'upstream' | 'upstream-pending' | 'empty'

export interface ResolvedInput {
  slot: string
  type: TypedValueType
  source: InputSource
  content: string | null
}

export interface StageState {
  kind: StageKind
  variant: StageVariant
  outputType: TypedValueType
  output: string | null
  outputs: (string | null)[]
  running: boolean
  inputs: ResolvedInput[]
  mainPrompt: string
  pickedIndex?: number
  pool?: string | null
  progress?: { value: number; max: number; text?: string } | null
  livePreview?: string | null
  error?: { message: string; type?: string; traceback?: string } | null
  slotWarnings?: string[]
   outputId?: number | null
   durationMs?: number | null
   preparingWorkflow?: boolean
   directorClips?: string | null
   textEdited?: boolean
   textEditing?: boolean
}

export const FX_PASSTHROUGH_CLASSES = new Set([
  'ComfyTV.VideoColorStage',
  'ComfyTV.VideoCurvesStage',
  'ComfyTV.VideoLUTStage',
  'ComfyTV.SelectiveColorStage',
  'ComfyTV.ChromaShiftStage',
  'ComfyTV.PseudocolorStage',
  'ComfyTV.PosterizeStage',
  'ComfyTV.GrayWorldStage',
  'ComfyTV.CDLStage',
  'ComfyTV.HistogramEqStage',
  'ComfyTV.Video360Stage',
  'ComfyTV.ShapeMaskStage',
  'ComfyTV.LensDistortStage',
  'ComfyTV.ChromaticAberrationStage',
  'ComfyTV.LensFlareStage',
  'ComfyTV.ParticlesStage',
  'ComfyTV.VideoBlurSharpenStage',
  'ComfyTV.VideoDenoiseStage',
  'ComfyTV.VideoDeinterlaceStage',
  'ComfyTV.VideoStylizeStage',
  'ComfyTV.HueCorrectStage',
  'ComfyTV.DespillStage',
  'ComfyTV.ColorSuppressStage',
  'ComfyTV.KeyerStage',
  'ComfyTV.PIKStage',
  'ComfyTV.MatteMorphStage',
  'ComfyTV.GlowStage',
  'ComfyTV.GodRaysStage',
  'ComfyTV.OldFilmStage',
  'ComfyTV.VideoTransformStage',
  'ComfyTV.FeedbackFXStage',
  'ComfyTV.StrobeStage',
  'ComfyTV.ArtFXStage',
  'ComfyTV.GlitchFXStage',
  'ComfyTV.KaleidoscopeStage',
  'ComfyTV.WaveWarpStage',
  'ComfyTV.WaterStage',
  'ComfyTV.LightGraffitiStage',
  'ComfyTV.Select0rStage',
  'ComfyTV.Card3DStage',
  'ComfyTV.RegrainStage',
])

export const FX_SIDE_SLOTS: Record<string, string[]> = {
  'ComfyTV.KeyerStage': ['in_mask', 'out_mask', 'bg_video'],
  'ComfyTV.PIKStage': ['clean_plate_video', 'clean_plate', 'in_mask',
    'out_mask', 'bg_video'],
  'ComfyTV.VideoTransformStage': ['track'],
  'ComfyTV.ShapeMaskStage': ['shape_image'],
  'ComfyTV.ParticlesStage': ['mask_video', 'mask_image'],
}

export function isChainableFx(node: unknown): boolean {
  const n = node as {
    comfyClass?: unknown
    type?: unknown
    inputs?: { name?: string; link?: unknown }[]
  }
  const cls = String(n?.comfyClass ?? n?.type ?? '')
  if (!FX_PASSTHROUGH_CLASSES.has(cls)) return false
  const sides = FX_SIDE_SLOTS[cls]
  if (!sides) return true
  return !(n?.inputs ?? []).some((i) => sides.includes(String(i?.name))
    && i?.link != null)
}

const KIND_TO_TYPE: Record<StageKind, TypedValueType> = {
  text:           'COMFYTV_TEXT',
  image:          'COMFYTV_IMAGE',
  video:          'COMFYTV_VIDEO',
  audio:          'COMFYTV_AUDIO',
  panorama:       'COMFYTV_PANORAMA',
  storyboard:     'COMFYTV_STORYBOARD',
  'image-batch':  'COMFYTV_IMAGES',
  'image-picker': 'COMFYTV_IMAGE',
  'audio-picker': 'COMFYTV_AUDIO',
  'video-picker': 'COMFYTV_VIDEO',
  timeline:       'COMFYTV_TIMELINE',
  model:          'COMFYTV_MODEL',
  material:       'COMFYTV_MATERIAL',
  custom:         'COMFYTV_IMAGE',
}

export const useStageStore = defineStore('comfytv-stage', () => {
  const stages = new WeakMap<object, StageState>()
  const nodeOf = new WeakMap<StageState, any>()
  const refreshers = new WeakMap<object, () => void>()
  const stateTick = ref(0)

  function registerStage(
    node: object,
    kind: StageKind,
    variant: StageVariant = 'generator',
  ): StageState {
    const state = reactive<StageState>({
      kind,
      variant,
      outputType: KIND_TO_TYPE[kind],
      output: null,
      outputs: [null],
      running: false,
      inputs: [],
      mainPrompt: '',
    })
    stages.set(node, state)
    nodeOf.set(state, node)
    return state
  }

  function unregisterStage(node: object) {
    stages.delete(node)
    refreshers.delete(node)
  }

  function setRefresher(node: object, fn: () => void) {
    refreshers.set(node, fn)
  }

  function notifyConsumers(state: StageState) {
    const node = nodeOf.get(state)
    const graph: any = node?.graph
    if (!graph) { bumpStateTick(); return }
    const seen = new Set<any>()
    const visit = (n: any, depth: number) => {
      for (const out of n.outputs ?? []) {
        for (const linkId of out?.links ?? []) {
          const link = typeof graph.links?.get === 'function'
            ? graph.links.get(linkId)
            : graph.links?.[linkId]
          const target = link ? graph.getNodeById?.(link.target_id) : null
          if (!target || seen.has(target)) continue
          seen.add(target)
          refreshers.get(target)?.()
          if (depth < 16 && isChainableFx(target)) visit(target, depth + 1)
        }
      }
    }
    visit(node, 0)
  }

  function getStage(node: object): StageState | undefined {
    return stages.get(node)
  }

  function bumpStateTick() {
    stateTick.value++
  }

  function notifyDownstream() {
    bumpStateTick()
  }

  function resolveUpstreamValue(app: any, linkId: unknown, depth = 0): string | null {
    if (linkId == null || depth > 16) return null
    const linksMap: any = app?.graph?.links
    const link = (linksMap && typeof linksMap.get === 'function')
      ? linksMap.get(linkId)
      : (linksMap?.[linkId as any] ?? app?.graph?.getLink?.(linkId))
    const srcNode = link ? app?.graph?.getNodeById?.(link.origin_id) : null
    const srcState = srcNode ? stages.get(srcNode) : null
    const srcSlot = Number(link?.origin_slot) || 0
    if (srcNode && srcSlot === 0 && isChainableFx(srcNode)) {
      const vin = (srcNode.inputs || []).find((i: any) => i?.name === 'video')
      if (vin?.link != null) return resolveUpstreamValue(app, vin.link, depth + 1)
      return null
    }
    if (srcState) {
      const slotted = srcState.outputs?.[srcSlot]
      if (slotted != null && String(slotted).length > 0) return String(slotted)
      if (srcSlot === 0 && srcState.output) return String(srcState.output)
    }
    return null
  }

  function refreshStageInputs(node: any, state: StageState, app: any) {
    const out: ResolvedInput[] = []
    const inputs = node.inputs || []
    for (const inp of inputs) {
      const slot = inp.name as string
      const type = (inp.type || 'COMFYTV_TEXT') as TypedValueType

      if (inp.link == null) {
        out.push({ slot, type, source: 'empty', content: null })
        continue
      }

      const upstream = resolveUpstreamValue(app, inp.link)
      if (upstream != null) {
        out.push({ slot, type, source: 'upstream', content: upstream })
      } else {
        out.push({ slot, type, source: 'upstream-pending', content: null })
      }
    }
    state.inputs = out
  }

  function applyExecutedPayload(state: StageState, msg: any) {
    const payload = Array.isArray(msg?.output) ? msg.output[0] : msg?.output
    const picked = Array.isArray(msg?.picked) ? msg.picked[0] : msg?.picked
    const pickedIdxRaw = Array.isArray(msg?.picked_index) ? msg.picked_index[0] : msg?.picked_index
    const outId = Array.isArray(msg?.output_id) ? msg.output_id[0] : msg?.output_id
    const durationRaw = Array.isArray(msg?.duration_ms) ? msg.duration_ms[0] : msg?.duration_ms
    state.running = false
    state.progress = null
    setLivePreview(state, null)
    state.error = null
    if (state.textEdited && Number(outId) < Number(state.outputId)) return
    state.textEdited = false  // success clears any prior error
    if (payload == null) return
    const s = typeof payload === 'string' ? payload : String(payload)
    state.output = s
    while (state.outputs.length < 1) state.outputs.push(null)
    state.outputs[0] = s
    if (state.outputType === 'COMFYTV_VIDEO' && !isPoolPickerKind(state.kind)
        && state.variant !== 'loader'
        && !state.inputs.some((i) => i.content === s)) {
      void autoProxyOutput(s)
    }
    if (picked !== undefined && picked !== null) {
      const p = typeof picked === 'string' ? picked : String(picked)
      while (state.outputs.length < 2) state.outputs.push(null)
      state.outputs[1] = p
    }
    if (pickedIdxRaw != null && pickedIdxRaw !== '') {
      const idx = Number(pickedIdxRaw)
      if (Number.isFinite(idx) && idx >= 1) state.pickedIndex = idx
    }
    const customRaw = Array.isArray(msg?.custom_outputs) ? msg.custom_outputs[0] : msg?.custom_outputs
    if (customRaw != null) applyCustomOutputs(state, customRaw)
    const directorClips = Array.isArray(msg?.director_clips)
      ? msg.director_clips[0]
      : msg?.director_clips
    if (directorClips != null) state.directorClips = String(directorClips)
    state.outputId = (outId != null && outId !== '') ? Number(outId) : null
    state.durationMs = (durationRaw != null && durationRaw !== '' && Number.isFinite(Number(durationRaw)))
      ? Number(durationRaw)
      : null
    notifyConsumers(state)
  }

  function applyCustomOutputs(state: StageState, raw: unknown) {
    const multi = parseMultiOutputs(raw)
    OUTPUT_SLOTS.forEach((k, i) => {
      while (state.outputs.length <= i) state.outputs.push(null)
      state.outputs[i] = multi[k] ?? null
    })
  }

  function setPickerPool(node: any, state: StageState, poolJson: string) {
    if (state.pool === poolJson) return
    state.pool = poolJson
    const w = node?.widgets?.find((x: any) => x.name === 'pool')
    if (w) w.value = poolJson
    notifyConsumers(state)
  }

  function clearPickerPool(node: any, state: StageState) {
    setPickerPool(node, state, '')
    state.pickedIndex = 1
    const idx = node?.widgets?.find((x: any) => x.name === 'selected_index')
    if (idx) idx.value = 1
    setOutputSlot(state, 0, null)
  }

  function setOutputSlot(state: StageState, slot: number, value: string | null) {
    while (state.outputs.length <= slot) state.outputs.push(null)
    if (state.outputs[slot] === value) return
    state.outputs[slot] = value
    if (slot === 0) state.output = value
    notifyConsumers(state)
  }

  function applyExecutionError(
    state: StageState,
    error: { message: string; type?: string; traceback?: string },
  ) {
    state.running = false
    state.progress = null
    setLivePreview(state, null)
    state.error = error
  }

  function setLivePreview(state: StageState, url: string | null) {
    if (state.livePreview) URL.revokeObjectURL(state.livePreview)
    state.livePreview = url
  }

  function clearError(state: StageState) {
    state.error = null
  }

  return {
    stateTick,
    registerStage,
    unregisterStage,
    getStage,
    bumpStateTick,
    notifyDownstream,
    notifyConsumers,
    setRefresher,
    refreshStageInputs,
    resolveUpstreamValue,
    applyExecutedPayload,
    applyCustomOutputs,
    applyExecutionError,
    setLivePreview,
    clearError,
    setOutputSlot,
    setPickerPool,
    clearPickerPool,
  }
})

export function toImagePoolJson(content: string | null | undefined): string {
  const empty = JSON.stringify({ images: [] })
  if (!content) return empty
  const s = String(content).trim()
  if (!s) return empty
  let parsed: any
  try {
    parsed = JSON.parse(s)
  } catch {
    // Not JSON — a single image URL (COMFYTV_IMAGE) becomes a one-item batch.
    return JSON.stringify({ images: [{ index: '1', image_url: s }] })
  }
  // Parsed as JSON: only a real batch carries images; any other shape is empty.
  return parsed && Array.isArray(parsed.images) ? s : empty
}

export function computePickedImageUrl(state: StageState): string | null {
  const source = state.pool
    ? state.pool
    : state.inputs.find(i => i.slot === 'batch')?.content
  if (!source) return null
  return computePickedFromBatch(toImagePoolJson(source), state.pickedIndex ?? 1)
}

export function imagePoolCount(json: string | null | undefined): number {
  if (!json) return 0
  try {
    const p = JSON.parse(String(json))
    return Array.isArray(p?.images) ? p.images.length : 0
  } catch {
    return 0
  }
}

export function mergeImagePool(
  existingPoolJson: string | null | undefined,
  incomingJson: string | null | undefined,
): string {
  const parse = (s: string | null | undefined): Array<Record<string, any>> => {
    if (!s) return []
    try {
      const p = JSON.parse(String(s))
      return Array.isArray(p?.images) ? p.images : []
    } catch {
      return []
    }
  }
  const existing = parse(existingPoolJson)
  const seen = new Set(existing.map(im => String(im.image_url ?? '')))
  const fresh: Array<Record<string, any>> = []
  for (const im of parse(incomingJson)) {
    const url = String(im.image_url ?? '')
    if (!url || seen.has(url)) continue
    seen.add(url)
    fresh.push({ ...im })
  }
  const merged = [...fresh, ...existing]
  merged.forEach((im, i) => { im.index = String(i + 1) })
  return JSON.stringify({ images: merged })
}

export function nextPickerPool(
  currentPoolJson: string | null | undefined,
  incomingJson: string,
  append: boolean,
): string {
  return append ? mergeImagePool(currentPoolJson, incomingJson) : incomingJson
}

export function removeImageFromPool(
  poolJson: string | null | undefined,
  imageUrl: string,
): string {
  let images: Array<Record<string, any>> = []
  try {
    const p = JSON.parse(String(poolJson ?? ''))
    if (Array.isArray(p?.images)) images = p.images
  } catch {
    images = []
  }
  const filtered = images.filter(im => String(im.image_url ?? '') !== String(imageUrl))
  filtered.forEach((im, i) => { im.index = String(i + 1) })
  return JSON.stringify({ images: filtered })
}

export function batchImageUrls(batch: string | null | undefined): string[] {
  if (!batch) return []
  try {
    const parsed = JSON.parse(String(batch))
    const items = Array.isArray(parsed?.images) ? parsed.images : []
    return items.map((im: any) => String(im?.image_url ?? '')).filter(Boolean)
  } catch {
    return []
  }
}

export function computePickedFromBatch(batch: string | null | undefined, wantIdx: number): string | null {
  if (!batch) return null
  try {
    const parsed = JSON.parse(String(batch))
    const images: Array<{ index?: string; image_url?: string }> =
      Array.isArray(parsed?.clips) ? parsed.clips
        : Array.isArray(parsed?.images) ? parsed.images : []
    const match = images.find(im => Number(im.index) === wantIdx)
      ?? images[wantIdx - 1]
    return match?.image_url ?? null
  } catch {
    return null
  }
}

