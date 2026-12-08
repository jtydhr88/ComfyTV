import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp, defineComponent, nextTick } from 'vue'

vi.mock('@/components/stages/ModelPreview.vue', () => ({
  default: defineComponent({ name: 'ModelPreviewStub', render: () => null }),
}))
vi.mock('@/components/stages/VideoColorStageCard.vue', () => ({
  default: defineComponent({ name: 'VideoColorStub', render: () => null }),
}))
vi.mock('@/components/stages/VideoCurvesStageCard.vue', () => ({
  default: defineComponent({ name: 'VideoCurvesStub', render: () => null }),
}))
vi.mock('@/components/stages/RelightStageCard.vue', () => ({
  default: defineComponent({ name: 'RelightStub', render: () => null }),
}))
vi.mock('@/components/stages/Scene3DStageCard.vue', () => ({
  default: defineComponent({ name: 'Scene3DStub', render: () => null }),
}))
vi.mock('@/director3d/Director3dNode.vue', () => ({
  default: defineComponent({ name: 'Director3dStub', render: () => null }),
}))
vi.mock('@/components/dialog/ComfyTVDialog.vue', () => ({
  default: defineComponent({ name: 'DialogStub', render: () => null }),
}))
vi.mock('@/components/LightboxHost.vue', () => ({
  default: defineComponent({ name: 'LightboxStub', render: () => null }),
}))
vi.mock('@/components/widgets/VideoPlayerLite.vue', () => ({
  default: defineComponent({
    name: 'VideoPlayerLiteStub',
    setup(_, { expose }) {
      expose({ videoEl: null })
      return () => null
    },
  }),
}))
vi.mock('@/components/widgets/ProxiedVideo.vue', () => ({
  default: defineComponent({ name: 'ProxiedVideoStub', render: () => null }),
}))

import ComfyTVMountHost from '@/components/ComfyTVMountHost.vue'
import { mounts } from '@/composables/stages/widgetMounts'
import { i18n } from '@/i18n'
import { app } from '@/lib/comfyApp'
import { useStageStore, type StageKind, type StageVariant } from '@/stores/stageStore'
import CustomParamsV2 from '@/v2/CustomParamsV2.vue'
import { V2_SHELLS } from '@/v2/registry'
import { hasOutputToolbar } from '@/v2/outputToolbar'
import '@/v2/imageBatchShell'
import '@/v2/poolPickersV2'
import '@/v2/cropV2'
import '@/v2/transformV2'
import '@/v2/videoFxChainConfigs'
import '@/v2/videoFxToolConfigs'
import '@/v2/audioFxV2'
import '@/v2/richV2'
import '@/v2/scene3dV2'
import '@/v2/director3dV2'
import '@/v2/relightV2'
import '@/v2/loadersV2'
import '@/v2/generatorV2'

interface Meta {
  kind: StageKind
  variant?: StageVariant
}

const SHELL_META: Record<string, Meta> = {
  'ComfyTV.ImageStage': { kind: 'image-batch' },
  'ComfyTV.ShotImagesStage': { kind: 'image-batch' },
  'ComfyTV.ImageVariationsStage': { kind: 'image-batch' },
  'ComfyTV.ImagePickerStage': { kind: 'image-picker' },
  'ComfyTV.CustomStage': { kind: 'custom' },
  'ComfyTV.VideoPickerStage': { kind: 'video-picker' },
  'ComfyTV.AudioPickerStage': { kind: 'audio-picker' },
  'ComfyTV.CropStage': { kind: 'image', variant: 'transform' },
  'ComfyTV.RotateStage': { kind: 'image', variant: 'transform' },
  'ComfyTV.MirrorStage': { kind: 'image', variant: 'transform' },
  'ComfyTV.ColorGradeStage': { kind: 'image', variant: 'transform' },
  'ComfyTV.CompareStage': { kind: 'image', variant: 'transform' },
  'ComfyTV.GridSplitStage': { kind: 'image-batch', variant: 'transform' },
  'ComfyTV.ImageConcatStage': { kind: 'image', variant: 'transform' },
  'ComfyTV.VideoColorStage': { kind: 'video' },
  'ComfyTV.VideoCurvesStage': { kind: 'video' },
  'ComfyTV.VideoLUTStage': { kind: 'video' },
  'ComfyTV.SelectiveColorStage': { kind: 'video' },
  'ComfyTV.CDLStage': { kind: 'video' },
  'ComfyTV.HistogramEqStage': { kind: 'video' },
  'ComfyTV.GrayWorldStage': { kind: 'video' },
  'ComfyTV.PseudocolorStage': { kind: 'video' },
  'ComfyTV.HueCorrectStage': { kind: 'video' },
  'ComfyTV.Select0rStage': { kind: 'video' },
  'ComfyTV.KeyerStage': { kind: 'video' },
  'ComfyTV.PIKStage': { kind: 'video' },
  'ComfyTV.DespillStage': { kind: 'video' },
  'ComfyTV.ColorSuppressStage': { kind: 'video' },
  'ComfyTV.MatteMorphStage': { kind: 'video' },
  'ComfyTV.ShapeMaskStage': { kind: 'video' },
  'ComfyTV.LensDistortStage': { kind: 'video' },
  'ComfyTV.ChromaticAberrationStage': { kind: 'video' },
  'ComfyTV.LensFlareStage': { kind: 'video' },
  'ComfyTV.GlowStage': { kind: 'video' },
  'ComfyTV.GodRaysStage': { kind: 'video' },
  'ComfyTV.VideoBlurSharpenStage': { kind: 'video' },
  'ComfyTV.VideoDenoiseStage': { kind: 'video' },
  'ComfyTV.VideoDeinterlaceStage': { kind: 'video' },
  'ComfyTV.PosterizeStage': { kind: 'video' },
  'ComfyTV.OldFilmStage': { kind: 'video' },
  'ComfyTV.ArtFXStage': { kind: 'video' },
  'ComfyTV.GlitchFXStage': { kind: 'video' },
  'ComfyTV.KaleidoscopeStage': { kind: 'video' },
  'ComfyTV.WaveWarpStage': { kind: 'video' },
  'ComfyTV.StrobeStage': { kind: 'video' },
  'ComfyTV.FeedbackFXStage': { kind: 'video' },
  'ComfyTV.RegrainStage': { kind: 'video' },
  'ComfyTV.VideoStylizeStage': { kind: 'video' },
  'ComfyTV.ChromaShiftStage': { kind: 'video' },
  'ComfyTV.VideoTransformStage': { kind: 'video' },
  'ComfyTV.Video360Stage': { kind: 'video' },
  'ComfyTV.Card3DStage': { kind: 'video' },
  'ComfyTV.ParticlesStage': { kind: 'video' },
  'ComfyTV.WaterStage': { kind: 'video' },
  'ComfyTV.LightGraffitiStage': { kind: 'video' },
  'ComfyTV.VideoClipStage': { kind: 'video' },
  'ComfyTV.VideoCropStage': { kind: 'video' },
  'ComfyTV.VideoSplitStage': { kind: 'video' },
  'ComfyTV.VideoConcatStage': { kind: 'video' },
  'ComfyTV.VideoSpeedStage': { kind: 'video' },
  'ComfyTV.VideoRotateStage': { kind: 'video' },
  'ComfyTV.VideoVolumeStage': { kind: 'video' },
  'ComfyTV.VideoMuxAudioStage': { kind: 'video' },
  'ComfyTV.VideoResizeStage': { kind: 'video' },
  'ComfyTV.VideoFramesStage': { kind: 'image-batch' },
  'ComfyTV.VideoExtractFrameStage': { kind: 'image' },
  'ComfyTV.TimeRemapStage': { kind: 'video' },
  'ComfyTV.SequenceStage': { kind: 'video' },
  'ComfyTV.SceneDetectStage': { kind: 'image-batch' },
  'ComfyTV.VideoChromaKeyStage': { kind: 'video' },
  'ComfyTV.VideoCompositeStage': { kind: 'video' },
  'ComfyTV.CornerPinStage': { kind: 'video' },
  'ComfyTV.RotoMaskStage': { kind: 'video' },
  'ComfyTV.KeyMixStage': { kind: 'video' },
  'ComfyTV.MatteMonitorStage': { kind: 'video' },
  'ComfyTV.MaskPropagateStage': { kind: 'video' },
  'ComfyTV.PaintStrokeStage': { kind: 'video' },
  'ComfyTV.STMapStage': { kind: 'video' },
  'ComfyTV.STMapGenStage': { kind: 'image' },
  'ComfyTV.ZDefocusStage': { kind: 'video' },
  'ComfyTV.FrameBlendStage': { kind: 'video' },
  'ComfyTV.VideoTransitionStage': { kind: 'video' },
  'ComfyTV.VideoLumaWipeStage': { kind: 'video' },
  'ComfyTV.VideoStabilizeStage': { kind: 'video' },
  'ComfyTV.VideoStabilizeV2Stage': { kind: 'video' },
  'ComfyTV.Video360StabilizeStage': { kind: 'video' },
  'ComfyTV.VideoInterpolateStage': { kind: 'video' },
  'ComfyTV.FaceBlurStage': { kind: 'video' },
  'ComfyTV.SpotRemoverStage': { kind: 'video' },
  'ComfyTV.VideoScopesStage': { kind: 'image' },
  'ComfyTV.ContactSheetStage': { kind: 'image' },
  'ComfyTV.AudioMeterStage': { kind: 'video' },
  'ComfyTV.TitleStage': { kind: 'video' },
  'ComfyTV.SubtitleStage': { kind: 'video' },
  'ComfyTV.AnnotateStage': { kind: 'video' },
  'ComfyTV.KenBurnsStage': { kind: 'video' },
  'ComfyTV.SlitScanStage': { kind: 'video' },
  'ComfyTV.FXChainStage': { kind: 'video' },
  'ComfyTV.RelightStage': { kind: 'image', variant: 'loader' },
  'ComfyTV.Scene3DStage': { kind: 'image', variant: 'loader' },
  'ComfyTV.Director3DStage': { kind: 'image', variant: 'loader' },
  'ComfyTV.TextLoaderStage': { kind: 'text', variant: 'loader' },
  'ComfyTV.ImageLoaderStage': { kind: 'image', variant: 'loader' },
  'ComfyTV.VideoLoaderStage': { kind: 'video', variant: 'loader' },
  'ComfyTV.AudioLoaderStage': { kind: 'audio', variant: 'loader' },
  'ComfyTV.AssetImageLoaderStage': { kind: 'image', variant: 'loader' },
  'ComfyTV.AssetVideoLoaderStage': { kind: 'video', variant: 'loader' },
  'ComfyTV.AssetAudioLoaderStage': { kind: 'audio', variant: 'loader' },
  'ComfyTV.AssetTextLoaderStage': { kind: 'text', variant: 'loader' },
  'ComfyTV.AssetModelLoaderStage': { kind: 'model', variant: 'loader' },
  'ComfyTV.TextStage': { kind: 'text' },
  'ComfyTV.SubtitleGenStage': { kind: 'text' },
  'ComfyTV.VideoStage': { kind: 'video' },
  'ComfyTV.VideoUpscaleStage': { kind: 'video' },
  'ComfyTV.AudioStage': { kind: 'audio' },
  'ComfyTV.SpeechStage': { kind: 'audio' },
  'ComfyTV.AudioExtractVocalStage': { kind: 'audio' },
  'ComfyTV.AudioExtractBgStage': { kind: 'audio' },
  'ComfyTV.AudioDynamicsStage': { kind: 'audio' },
  'ComfyTV.AudioLoudnessStage': { kind: 'audio' },
  'ComfyTV.AudioDuckStage': { kind: 'audio' },
  'ComfyTV.AudioEQStage': { kind: 'audio' },
  'ComfyTV.AudioSaturateStage': { kind: 'audio' },
  'ComfyTV.AudioModulationStage': { kind: 'audio' },
  'ComfyTV.AudioEchoStage': { kind: 'audio' },
  'ComfyTV.AudioStereoStage': { kind: 'audio' },
  'ComfyTV.AudioTimePitchStage': { kind: 'audio' },
  'ComfyTV.AudioDenoiseStage': { kind: 'audio' },
  'ComfyTV.AudioNoiseReductionStage': { kind: 'audio' },
  'ComfyTV.AudioRepairStage': { kind: 'audio' },
  'ComfyTV.AudioConvolveStage': { kind: 'audio' },
  'ComfyTV.AudioDeconvolveStage': { kind: 'audio' },
  'ComfyTV.MuseReverbStage': { kind: 'audio' },
  'ComfyTV.AudioMixStage': { kind: 'audio' },
  'ComfyTV.AudioCrossfadeStage': { kind: 'audio' },
  'ComfyTV.AudioStemSplitStage': { kind: 'audio' },
  'ComfyTV.AudioVideoDemuxAudioStage': { kind: 'audio' },
  'ComfyTV.AudioVideoDemuxVideoStage': { kind: 'video' },
  'ComfyTV.AudioClipStage': { kind: 'audio' },
  'ComfyTV.AudioSplitStage': { kind: 'audio' },
  'ComfyTV.AudioAnalyzeStage': { kind: 'text' },
  'ComfyTV.AudioMIRStage': { kind: 'text' },
  'ComfyTV.AudioVisualizeStage': { kind: 'image' },
  'ComfyTV.AudioSegmentExportStage': { kind: 'text' },
  'ComfyTV.AudioReactiveStage': { kind: 'text' },
  'ComfyTV.AudioSweepStage': { kind: 'audio' },
  'ComfyTV.SF2SynthStage': { kind: 'audio' },
  'ComfyTV.ClickTrackStage': { kind: 'audio' },
  'ComfyTV.ChordAccompStage': { kind: 'text' },
  'ComfyTV.ScoreToMidiStage': { kind: 'text' },
  'ComfyTV.ScoreStage': { kind: 'text' },
  'ComfyTV.ScoreEditorStage': { kind: 'text' },
  'ComfyTV.MidiEditorStage': { kind: 'audio' },
  'ComfyTV.ExpressionStage': { kind: 'text' },
  'ComfyTV.MotionTrackStage': { kind: 'text' },
  'ComfyTV.PatternStage': { kind: 'video' },
  'ComfyTV.PanoramaStage': { kind: 'panorama' },
  'ComfyTV.PanoramaCurrentViewStage': { kind: 'image', variant: 'transform' },
  'ComfyTV.PanoramaMultiViewStage': { kind: 'image-batch', variant: 'transform' },
  'ComfyTV.StoryboardStage': { kind: 'storyboard' },
  'ComfyTV.StoryboardEditorStage': { kind: 'image', variant: 'loader' },
  'ComfyTV.LayerEditorStage': { kind: 'image', variant: 'loader' },
  'ComfyTV.MaterialStage': { kind: 'material' },
  'ComfyTV.ModelLoaderStage': { kind: 'model', variant: 'loader' },
  'ComfyTV.MeshPrimitiveStage': { kind: 'model', variant: 'loader' },
  'ComfyTV.MeshOpStage': { kind: 'model' },
  'ComfyTV.MeshBakeMapsStage': { kind: 'model' },
  'ComfyTV.MeshBooleanStage': { kind: 'model' },
  'ComfyTV.LineArtStage': { kind: 'image' },
  'ComfyTV.PosterStage': { kind: 'image' },
  'ComfyTV.SplitPartStage': { kind: 'image-batch' },
  'ComfyTV.EraseStage': { kind: 'image' },
  'ComfyTV.InpaintStage': { kind: 'image' },
  'ComfyTV.OutpaintStage': { kind: 'image' },
  'ComfyTV.MultiangleStage': { kind: 'image' },
  'ComfyTV.DirectorStage': { kind: 'video' },
  'ComfyTV.Model3DStage': { kind: 'model' },
  'ComfyTV.TimelineVideoStage': { kind: 'video' },
  'ComfyTV.UpscaleStage': { kind: 'image' },
  'ComfyTV.ImageEditStage': { kind: 'image' },
  'ComfyTV.CutoutStage': { kind: 'image' },
}

const EXTRA_WIDGETS: Record<string, Array<[string, string]>> = {
  'ComfyTV.ImageStage': [['resolution', 'combo'], ['aspect_ratio', 'combo'], ['batch_size', 'number'], ['selected_index', 'number']],
  'ComfyTV.ShotImagesStage': [['selected_index', 'number']],
  'ComfyTV.ImageVariationsStage': [['variant_count', 'number'], ['selected_index', 'number']],
  'ComfyTV.ImagePickerStage': [['selected_index', 'number'], ['pool', 'string']],
  'ComfyTV.VideoPickerStage': [['selected_index', 'number'], ['pool', 'string']],
  'ComfyTV.AudioPickerStage': [['selected_index', 'number'], ['pool', 'string']],
  'ComfyTV.VideoStage': [['resolution', 'combo'], ['aspect_ratio', 'combo'], ['duration_s', 'number'], ['generate_audio', 'toggle']],
  'ComfyTV.DirectorStage': [['resolution', 'combo'], ['aspect_ratio', 'combo'], ['generate_audio', 'toggle']],
  'ComfyTV.AudioStage': [['lyrics', 'customtext'], ['duration_s', 'number'], ['bpm', 'number'], ['timesignature', 'combo'], ['keyscale', 'combo'], ['language', 'combo']],
  'ComfyTV.SpeechStage': [['voice', 'string'], ['language', 'combo'], ['speed', 'number'], ['reference_text', 'customtext']],
  'ComfyTV.UpscaleStage': [['scale', 'combo']],
  'ComfyTV.VideoUpscaleStage': [['scale', 'combo']],
  'ComfyTV.ImageLoaderStage': [['image', 'combo']],
  'ComfyTV.VideoLoaderStage': [['video', 'combo']],
  'ComfyTV.AudioLoaderStage': [['audio', 'combo']],
  'ComfyTV.AssetImageLoaderStage': [['asset_id', 'number']],
  'ComfyTV.AssetVideoLoaderStage': [['asset_id', 'number']],
  'ComfyTV.AssetAudioLoaderStage': [['asset_id', 'number']],
  'ComfyTV.AssetTextLoaderStage': [['asset_id', 'number']],
  'ComfyTV.AssetModelLoaderStage': [['asset_id', 'number']],
  'ComfyTV.FXChainStage': [['out_colorspace', 'combo'], ['out_size', 'combo'], ['out_fps', 'combo'], ['out_codec', 'combo'], ['out_quality', 'combo']],
}

let nodeSeq = 1

function makeWidget(name: string, type: string) {
  const w: Record<string, unknown> = { name, type, options: { values: [] } }
  if (type === 'customtext') {
    let backing = ''
    Object.defineProperty(w, 'value', {
      configurable: false,
      enumerable: true,
      get: () => backing,
      set: (v: unknown) => { backing = String(v ?? '') },
    })
  } else if (type === 'number') {
    w.value = 1
  } else {
    w.value = ''
  }
  return w
}

function makeNode(cls: string) {
  const short = cls.replace('ComfyTV.', '')
  const widgets: Array<Record<string, unknown>> = [
    makeWidget('workflow', 'combo'),
    makeWidget('main_prompt', 'customtext'),
    makeWidget('custom_params', 'string'),
  ]
  for (const [name, type] of EXTRA_WIDGETS[cls] ?? []) {
    widgets.push(makeWidget(name, type))
  }
  const node: Record<string, any> = {
    id: nodeSeq++,
    comfyClass: cls,
    type: cls,
    title: short,
    constructor: { title: short },
    properties: {},
    widgets,
    inputs: [],
    outputs: [],
    pos: [0, 0],
    size: [420, 460],
    flags: {},
    setSize(v: [number, number]) { this.size = v },
    computeSize: () => [210, 999],
    setDirtyCanvas: () => {},
    addDOMWidget(name: string, type: string, element: HTMLElement, options: Record<string, unknown>) {
      const w = { name, type, element, options, value: undefined }
      widgets.push(w as any)
      return w
    },
    connect: () => {},
  }
  return node
}

const shellEntries = Object.entries(V2_SHELLS)

describe('V2 shell smoke', () => {
  let pinia: ReturnType<typeof createPinia>

  beforeEach(() => {
    pinia = createPinia()
    setActivePinia(pinia)
    mounts.splice(0, mounts.length)
    const anyApp = app as any
    anyApp.api.apiURL = (p: string) => p
    anyApp.extensionManager = { toast: { add: () => {} } }
    vi.stubGlobal('ResizeObserver', class {
      constructor(private cb: () => void) {}
      observe(el: Element) { el.addEventListener('resize', () => this.cb()) }
      unobserve() {}
      disconnect() {}
    })
    anyApp.graph.getNodeById = () => undefined
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    mounts.splice(0, mounts.length)
    document.body.innerHTML = ''
  })

  it('covers every registered shell with meta', () => {
    const missing = shellEntries.map(([cls]) => cls).filter(cls => !SHELL_META[cls])
    expect(missing, `add SHELL_META entries for: ${missing.join(', ')}`).toEqual([])
  })

  const ENV_LIMITED = new Set([
    'ComfyTV.PanoramaStage',
    'ComfyTV.PanoramaCurrentViewStage',
    'ComfyTV.PanoramaMultiViewStage',
    'ComfyTV.MaterialStage',
    'ComfyTV.MeshPrimitiveStage',
    'ComfyTV.MeshOpStage',
    'ComfyTV.MeshBakeMapsStage',
    'ComfyTV.MeshBooleanStage',
    'ComfyTV.MultiangleStage',
    'ComfyTV.LineArtStage',
    'ComfyTV.StoryboardEditorStage',
    'ComfyTV.LayerEditorStage',
    'ComfyTV.PosterStage',
    'ComfyTV.EraseStage',
    'ComfyTV.InpaintStage',
  ])
  const ENV_ERROR_PATTERNS = [
    /Failed to create 2D context/i,
    /getContext/i,
    /localStorage/i,
    /drawImage/,
    /templateDefs\.filter|templates\.value\.map/,
  ]

  it('panel collapse bar toggles, keeps Run, shows the info line, persists', () => {
    const node = makeNode('ComfyTV.VideoStage')
    node.widgets.find((w: any) => w.name === 'workflow').value = 'Wan 2.2'
    node.widgets.find((w: any) => w.name === 'main_prompt').value = 'a cat\nby the sea'
    V2_SHELLS['ComfyTV.VideoStage'](node as any, 'video', 'generator')

    const card = node.widgets.find((w: any) => w.name === 'v2_shell').element as HTMLElement
    const panel = card.querySelector('.v2-panel') as HTMLElement
    const bar = panel.querySelector('.v2-collapse') as HTMLElement
    const run = card.querySelector('.v2-run') as HTMLElement
    const info = bar.querySelector('.v2-collapse__info') as HTMLElement
    expect(bar).toBeTruthy()
    expect(panel.hasAttribute('data-v2-collapsed')).toBe(false)
    expect(bar.contains(run)).toBe(false)

    bar.click()
    expect(panel.hasAttribute('data-v2-collapsed')).toBe(true)
    expect(node.properties.v2_panel_collapsed).toBe(true)
    expect(bar.contains(run)).toBe(true)
    expect(info.textContent).toBe('Wan 2.2 · a cat by the sea')

    bar.click()
    expect(panel.hasAttribute('data-v2-collapsed')).toBe(false)
    expect(node.properties.v2_panel_collapsed).toBe(false)
    expect(bar.contains(run)).toBe(false)
    expect(panel.querySelector('.v2-panel__footer')!.contains(run)).toBe(true)
    node.onRemoved?.()
  })

  it('neither litegraph auto-size path can resize a V2 card', () => {
    const node = makeNode('ComfyTV.VideoStage')
    // a long title or many slot labels make the core width wider than the card
    node.computeSize = () => [900, 999]
    expect(node.computeSize()[1]).toBe(999)
    V2_SHELLS['ComfyTV.VideoStage'](node as any, 'video', 'generator')
    const [w, h] = node.size

    // what dynamicWidgets does when an autogrow group changes
    node.size[1] = node.computeSize([...node.size])[1]
    expect(node.size[1]).toBe(h)

    // what LGraphNode.expandToFitContent does when a slot is added
    const grown = node.computeSize()
    node.setSize([Math.max(w, grown[0]), Math.max(h, grown[1])])
    expect(node.size).toEqual([w, h])

    // a fixed minimum width, so the card can still be dragged narrower
    expect(node.computeSize()[0]).toBe(210)
    node.onRemoved?.()
  })

  it('the classic canvas lets a resize drag shrink a V2 card to a small floor', () => {
    const node = makeNode('ComfyTV.ImageStage')
    V2_SHELLS['ComfyTV.ImageStage'](node as any, 'image', 'generator')
    const shell = node.widgets.find((w: any) => w.name === 'v2_shell')
    const anyApp = app as any
    const prevCanvas = anyApp.canvas
    vi.stubGlobal('LiteGraph', { vueNodesMode: true })
    anyApp.canvas = { resizing_node: node }
    expect(node.computeSize()[1]).toBe(node.size[1])
    expect(shell.options.getMinHeight()).toBe(470)

    vi.stubGlobal('LiteGraph', { vueNodesMode: false })
    expect(node.computeSize()[1]).toBe(200)
    expect(shell.options.getMinHeight()).toBe(200)
    anyApp.canvas = { resizing_node: null }
    expect(node.computeSize()[1]).toBe(node.size[1])
    anyApp.canvas = prevCanvas
    node.onRemoved?.()
  })

  it('the card derives node height from chrome, so the preview never moves', () => {
    const node = makeNode('ComfyTV.VideoStage')
    V2_SHELLS['ComfyTV.VideoStage'](node as any, 'video', 'generator')
    const card = node.widgets.find((w: any) => w.name === 'v2_shell').element as HTMLElement
    const panel = card.querySelector('.v2-panel') as HTMLElement
    const preview = card.querySelector('.v2-preview') as HTMLElement
    const bar = panel.querySelector('.v2-collapse') as HTMLElement

    // happy-dom has no layout: stand in for one. Chrome is everything but the preview.
    let panelH = 220
    const PREVIEW = 300
    Object.defineProperty(preview, 'offsetHeight', { get: () => PREVIEW })
    Object.defineProperty(card, 'offsetHeight', { get: () => PREVIEW + panelH })
    Object.defineProperty(panel, 'offsetHeight', { get: () => panelH })
    const sync = (node as any).__comfytvSyncHeight as () => void
    expect(sync).toBeTypeOf('function')

    // hydration is absorbed: chrome grows before any user intent, node keeps its saved height
    const h0 = node.size[1]
    panelH = 260
    card.dispatchEvent(new Event('resize'))
    expect(node.size[1]).toBe(h0)
    panelH = 220

    // collapsing is just a chrome change; the shell does no height arithmetic of its own
    const press = () => bar.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    press()
    panelH = 40
    bar.click()
    expect(node.size[1]).toBe(h0 - 180)

    press()
    panelH = 220
    bar.click()
    expect(node.size[1]).toBe(h0)

    // and it is idempotent, so no trigger can ever double-count
    sync(); sync(); sync()
    expect(node.size[1]).toBe(h0)
    node.onRemoved?.()
  })

  it('a chrome jump that squeezes the preview to zero still restores it', () => {
    const node = makeNode('ComfyTV.VideoStage')
    V2_SHELLS['ComfyTV.VideoStage'](node as any, 'video', 'generator')
    const card = node.widgets.find((w: any) => w.name === 'v2_shell').element as HTMLElement
    const panel = card.querySelector('.v2-panel') as HTMLElement
    const preview = card.querySelector('.v2-preview') as HTMLElement
    const bar = panel.querySelector('.v2-collapse') as HTMLElement
    let panelH = 220
    let previewH = 300
    Object.defineProperty(preview, 'offsetHeight', { get: () => previewH })
    Object.defineProperty(card, 'offsetHeight', { get: () => previewH + panelH })
    const press = () => bar.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))

    press()
    const h0 = node.size[1]
    panelH = 40
    bar.click()
    expect(node.size[1]).toBe(h0 - 180)

    press()
    panelH = 520
    previewH = 0
    bar.click()
    expect(node.size[1]).toBe(h0 + 300)

    previewH = 300
    card.dispatchEvent(new Event('resize'))
    expect(node.size[1]).toBe(h0 + 300)
    node.onRemoved?.()
  })

  it('a result restores a squeezed preview to the card minimum once, then keeps a smaller drag', () => {
    for (const squeezed of [28, 0]) {
      const node = makeNode('ComfyTV.VideoStage')
      const api = V2_SHELLS['ComfyTV.VideoStage'](node as any, 'video', 'generator')!
      const card = node.widgets.find((w: any) => w.name === 'v2_shell').element as HTMLElement
      const preview = card.querySelector('.v2-preview') as HTMLElement
      const chrome = 220
      let previewH = squeezed
      Object.defineProperty(preview, 'offsetHeight', { get: () => previewH })
      Object.defineProperty(card, 'offsetHeight', { get: () => previewH + chrome })
      const store = useStageStore()
      const h0 = node.size[1]

      store.applyExecutedPayload(api.state, { output: ['/view?filename=a.mp4'] })
      expect(node.size[1], `preview ${squeezed}`).toBe(h0 + 170 - squeezed)

      previewH = 20
      node.size[1] = h0 + 20 - squeezed
      card.dispatchEvent(new Event('resize'))
      store.applyExecutedPayload(api.state, { output: ['/view?filename=b.mp4'] })
      expect(node.size[1], `preview ${squeezed}`).toBe(h0 + 20 - squeezed)
      node.onRemoved?.()
    }
  })

  it('a result grows the preview to the media aspect at the card width, unless dragged', () => {
    for (const drag of [false, true]) {
      const node = makeNode('ComfyTV.VideoStage')
      const api = V2_SHELLS['ComfyTV.VideoStage'](node as any, 'video', 'generator')!
      const card = node.widgets.find((w: any) => w.name === 'v2_shell').element as HTMLElement
      const preview = card.querySelector('.v2-preview') as HTMLElement
      const chrome = 220
      let previewH = 160
      Object.defineProperty(preview, 'offsetHeight', { get: () => previewH })
      Object.defineProperty(preview, 'clientWidth', { get: () => 380 })
      Object.defineProperty(card, 'offsetHeight', { get: () => previewH + chrome })
      card.dispatchEvent(new Event('resize'))
      card.dispatchEvent(new PointerEvent('pointerdown'))
      const h0 = node.size[1]
      if (drag) {
        previewH = 120
        node.size[1] = h0 - 40
        card.dispatchEvent(new Event('resize'))
      }
      const before = node.size[1]

      useStageStore().applyExecutedPayload(api.state, { output: ['/view?filename=a.mp4'] })
      const media = document.createElement('img')
      Object.defineProperty(media, 'naturalWidth', { get: () => 1024 })
      Object.defineProperty(media, 'naturalHeight', { get: () => 1024 })
      preview.appendChild(media)
      media.dispatchEvent(new Event('load'))
      expect(node.size[1], `drag ${drag}`).toBe(drag ? before : h0 + 380 - 160)
      node.onRemoved?.()
    }
  })

  it('a drag below the card minimum survives chrome changes and results', () => {
    for (const live of [true, false]) {
      const node = makeNode('ComfyTV.VideoStage')
      const api = V2_SHELLS['ComfyTV.VideoStage'](node as any, 'video', 'generator')!
      const card = node.widgets.find((w: any) => w.name === 'v2_shell').element as HTMLElement
      const preview = card.querySelector('.v2-preview') as HTMLElement
      let chrome = 220
      let previewH = 300
      Object.defineProperty(preview, 'offsetHeight', { get: () => previewH })
      Object.defineProperty(card, 'offsetHeight', { get: () => previewH + chrome })
      card.dispatchEvent(new Event('resize'))
      if (live) card.dispatchEvent(new PointerEvent('pointerdown'))
      const h0 = node.size[1]

      previewH = 0
      node.size[1] = h0 - 300
      card.dispatchEvent(new Event('resize'))
      expect(node.size[1], `live ${live}`).toBe(h0 - 300)

      card.dispatchEvent(new PointerEvent('pointerdown'))
      chrome += 30
      card.dispatchEvent(new Event('resize'))
      expect(node.size[1], `live ${live}`).toBe(h0 - 270)

      useStageStore().applyExecutedPayload(api.state, { output: ['/view?filename=a.mp4'] })
      expect(node.size[1], `live ${live}`).toBe(h0 - 270)
      node.onRemoved?.()
    }
  })

  it('a chrome change the shell never hears about still lands', () => {
    const node = makeNode('ComfyTV.VideoStage')
    V2_SHELLS['ComfyTV.VideoStage'](node as any, 'video', 'generator')
    const card = node.widgets.find((w: any) => w.name === 'v2_shell').element as HTMLElement
    const preview = card.querySelector('.v2-preview') as HTMLElement
    let chrome = 200
    const PREVIEW = 300
    Object.defineProperty(preview, 'offsetHeight', { get: () => PREVIEW })
    Object.defineProperty(card, 'offsetHeight', { get: () => PREVIEW + chrome })
    const sync = (node as any).__comfytvSyncHeight as () => void
    card.dispatchEvent(new PointerEvent('pointerdown'))
    const h = node.size[1]
    chrome += 43 // an upstream-text banner appears inside the prompt host
    sync()
    expect(node.size[1]).toBe(h + 43)
    chrome -= 43
    sync()
    expect(node.size[1]).toBe(h)
    node.onRemoved?.()
  })

  it('stacks preview cards by the real item count', async () => {
    const pool = (n: number) => JSON.stringify({
      images: Array.from({ length: n }, (_, i) => ({ image_url: `/view?filename=${i}.png` })),
    })
    const cases: Array<[string, StageKind, (state: any, json: string) => void]> = [
      ['ComfyTV.ImagePickerStage', 'image-picker', (st, json) => { st.pool = json }],
      ['ComfyTV.ImageStage', 'image-batch', (st, json) => { st.output = json }],
    ]
    for (const [cls, kind, feed] of cases) {
      const node = makeNode(cls)
      const api = V2_SHELLS[cls](node as any, kind, 'generator')!
      const preview = node.widgets.find((w: any) => w.name === 'v2_shell').element.querySelector('.v2-preview') as HTMLElement
      const stackFor = async (n: number) => { feed(api.state, pool(n)); await nextTick(); return preview.dataset.stack ?? '' }
      expect(await stackFor(1), cls).toBe('')
      expect(await stackFor(2), cls).toBe('1')
      expect(await stackFor(5), cls).toBe('2')
      node.onRemoved?.()
    }
  })

  it('workflow-driven fx shells mount the custom workflow params', () => {
    for (const cls of ['ComfyTV.OutpaintStage', 'ComfyTV.EraseStage']) {
      const node = makeNode(cls)
      V2_SHELLS[cls](node as any, SHELL_META[cls].kind, 'generator')
      expect(mounts.some(m => m.component === CustomParamsV2), cls).toBe(true)
      node.onRemoved?.()
    }
  })

  for (const [cls, attach] of shellEntries) {
    it(`attaches and renders islands for ${cls}`, async () => {
      const meta = SHELL_META[cls]
      if (!meta) return
      const node = makeNode(cls)

      const api = attach(node as any, meta.kind, meta.variant ?? 'generator')
      expect(api?.state, `${cls}: attach returned no stage api`).toBeTruthy()

      const shellWidget = node.widgets.find((w: any) => w.name === 'v2_shell')
      expect(shellWidget?.element, `${cls}: no v2_shell DOM widget`).toBeTruthy()
      const card = shellWidget.element as HTMLElement
      expect(
        card.classList.contains('v2-card') || !!card.querySelector('.v2-card'),
        `${cls}: shell root missing v2-card`,
      ).toBe(true)

      if (hasOutputToolbar(meta.kind)) {
        expect(card.querySelector('.v2-toolbar'), `${cls}: output toolbar missing`).toBeTruthy()
      }

      expect(mounts.length, `${cls}: shell registered no islands`).toBeGreaterThan(0)
      const registered = mounts.length

      const errors: string[] = []
      const host = createApp(ComfyTVMountHost)
      host.config.errorHandler = (err) => { errors.push(String(err)) }
      host.config.warnHandler = () => {}
      host.use(pinia)
      host.use(i18n)
      const rootEl = document.createElement('div')
      document.body.appendChild(rootEl)
      host.mount(rootEl)
      await nextTick()
      await new Promise(r => setTimeout(r, 0))
      await nextTick()

      const realErrors = ENV_LIMITED.has(cls)
        ? errors.filter(e => !ENV_ERROR_PATTERNS.some(p => p.test(e)))
        : errors
      expect(realErrors, `${cls}: island errors -> ${realErrors.join(' | ')}`).toEqual([])

      host.unmount()
      node.onRemoved?.()
      expect(mounts.length, `${cls}: ${registered} islands registered but ${mounts.length} left after onRemoved — leak`).toBe(0)
    })
  }
})
