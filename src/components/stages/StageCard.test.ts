import { screen, waitFor } from '@testing-library/vue'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'

import { renderWithPlugins } from '@/__tests__/renderHelpers'
import { clearStageDefaultsCache } from '@/composables/stages/useStagePresets'
import type { StageState } from '@/stores/stageStore'

vi.mock('./MainPromptInput.vue', () => ({
  default: defineComponent({ render: () => h('div', { class: 'stub-main-prompt' }) }),
}))

const fetchStageDefaults = vi.fn()
const listStagePresets = vi.fn()
const uploadBlobNamed = vi.hoisted(() => vi.fn(async (file: File) => ({
  name: file.name,
  subfolder: 'comfytv/uploads',
  type: 'input',
  url: `/view?filename=${encodeURIComponent(file.name)}&subfolder=comfytv%2Fuploads&type=input`,
})))
vi.mock('@/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/api')>()
  return {
    ...actual,
    fetchStageDefaults: (...a: unknown[]) => fetchStageDefaults(...a),
    listStagePresets: (...a: unknown[]) => listStagePresets(...a),
  }
})
vi.mock('@/utils/uploadCanvas', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/utils/uploadCanvas')>()
  return { ...actual, uploadBlobNamed }
})

function makeState(over: Partial<StageState> = {}): StageState {
  return {
    kind: 'image',
    variant: 'generator',
    outputType: 'COMFYTV_IMAGE',
    output: null,
    outputs: [null],
    running: false,
    inputs: [],
    mainPrompt: '',
    ...over,
  } as StageState
}

function renderCard(state: StageState, extraProps: Record<string, unknown> = {}) {
  return renderWithPlugins(StageCard, {
    stubActions: false,
    props: {
      state,
      node: { widgets: [] },
      onRunRequest: vi.fn(),
      onCancelRequest: vi.fn(),
      onDisconnect: vi.fn(),
      onAction: vi.fn(),
      ...extraProps,
    },
  })
}

const { default: StageCard } = await import('./StageCard.vue')

describe('StageCard — base states', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    clearStageDefaultsCache()
    fetchStageDefaults.mockResolvedValue({ defaults: {} })
    listStagePresets.mockResolvedValue({ presets: [] })
  })

  it('renders an enabled run button even when the stage has no prompt and no inputs', () => {
    renderCard(makeState())
    const btn = document.querySelector('.run-btn') as HTMLButtonElement
    expect(btn).toBeInTheDocument()
    expect(btn).not.toBeDisabled()
  })

  it('disables the run button while the workflow is preparing', () => {
    renderCard(makeState({ preparingWorkflow: true }))
    const btn = document.querySelector('.run-btn') as HTMLButtonElement
    expect(btn).toBeDisabled()
  })

  it('enables the run button once a prompt is set', () => {
    renderCard(makeState({ mainPrompt: 'a cat' }))
    const btn = document.querySelector('.run-btn') as HTMLButtonElement
    expect(btn).not.toBeDisabled()
  })

  it('shows the cancel button while running', () => {
    renderCard(makeState({ running: true }))
    expect(screen.getByText(/cancel|⏹/i)).toBeInTheDocument()
  })

  it('shows the "preparing workflow" label when state.preparingWorkflow is set', () => {
    renderCard(makeState({ preparingWorkflow: true }))
    expect(screen.getByText(/preparing|⏳/i)).toBeInTheDocument()
  })

  it('shows the rerun label when state already has an output', () => {
    const { container } = renderCard(makeState({ output: '/view?filename=x.png' }))
    expect(screen.getByText(/re-?run/i)).toBeInTheDocument()
    expect(container.querySelector('.run-btn .pi-refresh')).toBeInTheDocument()
  })

  it('renders an error banner when state.error is set', () => {
    const { container } = renderCard(makeState({
      error: { message: 'boom', type: 'BackendCrash' },
    }))
    expect(container.querySelector('.error-row')).toBeInTheDocument()
    expect(screen.getByText(/boom/)).toBeInTheDocument()
    expect(screen.getByText(/BackendCrash:/)).toBeInTheDocument()
  })

  it('lists the workflow slot warnings on the card', () => {
    const { container } = renderCard(makeState({
      slotWarnings: ['wf only consumes 1 image input'],
    }))
    expect(container.querySelector('.slot-warnings')).toBeInTheDocument()
    expect(screen.getByText(/only consumes 1 image input/)).toBeInTheDocument()
  })

  it('shows a Cancelled banner with the dedicated styling', () => {
    const { container } = renderCard(makeState({
      error: { message: 'user cancelled', type: 'Cancelled' },
    }))
    const banner = container.querySelector('.error-row.is-cancel-banner')
    expect(banner).toBeInTheDocument()
    expect(banner?.querySelector('.pi-stop-circle')).toBeInTheDocument()
  })

  it('hides the run button for loader stages', () => {
    renderCard(makeState({ variant: 'loader', kind: 'image' }))
    const runBtns = document.querySelectorAll('.run-btn')
    expect(runBtns).toHaveLength(0)
  })

  it('accepts a macOS promised image dropped on the preview even when it stops propagation', async () => {
    const widget = {
      name: 'image',
      value: 'old.png',
      options: { values: ['old.png'] },
      callback: vi.fn(),
    }
    const { container } = renderCard(makeState({
      variant: 'loader',
      kind: 'image',
      output: '/view?filename=old.png&type=input',
    }), {
      node: { comfyClass: 'ComfyTV.ImageLoaderStage', widgets: [widget] },
    })
    const preview = container.querySelector('img') as HTMLImageElement
    expect(preview).toBeInTheDocument()
    preview.addEventListener('drop', (event) => event.stopPropagation())

    const photo = new File(['new image'], 'Photos Export.HEIC', { type: '' })
    const event = new Event('drop', { bubbles: true, cancelable: true }) as DragEvent
    Object.defineProperty(event, 'dataTransfer', { value: {
      types: ['com.apple.filepromise'],
      items: [{ kind: 'file', type: '' }],
      files: [photo],
      dropEffect: 'none',
      getData: () => '',
    } })
    preview.dispatchEvent(event)

    await waitFor(() => expect(uploadBlobNamed).toHaveBeenCalledWith(photo, {
      subfolder: 'comfytv/uploads',
      filename: 'Photos Export.HEIC',
    }))
    await waitFor(() => expect(widget.value).toBe('comfytv/uploads/Photos Export.HEIC'))
  })

  it('hides the run button for image-picker kind', () => {
    renderCard(makeState({ kind: 'image-picker' }))
    const runBtns = document.querySelectorAll('.run-btn')
    expect(runBtns).toHaveLength(0)
  })

  it('fires onRunRequest when the run button is clicked (prompt makes it runnable)', async () => {
    const onRunRequest = vi.fn()
    renderCard(makeState({ mainPrompt: 'a cat' }), { onRunRequest })
    await userEvent.click(document.querySelector('.run-btn') as HTMLButtonElement)
    expect(onRunRequest).toHaveBeenCalledTimes(1)
  })

  it('fires onCancelRequest when the cancel button is clicked while running', async () => {
    const onCancelRequest = vi.fn()
    renderCard(makeState({ running: true }), { onCancelRequest })
    await userEvent.click(document.querySelector('.run-btn.is-cancel') as HTMLButtonElement)
    expect(onCancelRequest).toHaveBeenCalledTimes(1)
  })

  it('shows a progress bar with the right fill % while running', () => {
    const { container } = renderCard(makeState({
      running: true,
      progress: { value: 3, max: 10, text: 'step 3 / 10' },
    }))
    const fill = container.querySelector('.progress-fill') as HTMLElement
    expect(fill.style.width).toBe('30%')
    expect(screen.getByText('step 3 / 10')).toBeInTheDocument()
  })

  it('renders the action toolbar only after an output exists', () => {
    const { container, rerender } = renderCard(makeState({ kind: 'image' }))
    expect(container.querySelector('.action-list')).toBeNull()

    void rerender({
      state: makeState({ kind: 'image', output: '/view?x=1' }),
      node: { widgets: [] },
      onRunRequest: vi.fn(),
      onCancelRequest: vi.fn(),
      onDisconnect: vi.fn(),
      onAction: vi.fn(),
    })
    return Promise.resolve().then(() => {
      expect(container.querySelector('.action-list')).toBeInTheDocument()
    })
  })

  it('hideOutput=true suppresses the output section', () => {
    const { container } = renderCard(makeState({ output: 'foo' }), { hideOutput: true })
    expect(container.querySelector('.output')).toBeNull()
  })
})

describe('StageCard — video output collapse', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    clearStageDefaultsCache()
    fetchStageDefaults.mockResolvedValue({ defaults: {} })
    listStagePresets.mockResolvedValue({ presets: [] })
  })

  it('renders an expanded toggle for video stages and hides the preview when collapsed', async () => {
    const { container } = renderCard(
      makeState({ kind: 'video', outputType: 'COMFYTV_VIDEO', output: '/view?filename=clip.mp4' }),
      { node: { id: 990001, widgets: [] } },
    )
    const toggle = container.querySelector('.output button[aria-expanded]') as HTMLButtonElement
    expect(toggle).toBeInTheDocument()
    expect(toggle.getAttribute('aria-expanded')).toBe('true')

    const previewWrap = container.querySelectorAll('.output > div')[1] as HTMLElement
    expect(previewWrap.style.display).not.toBe('none')

    await userEvent.click(toggle)
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(previewWrap.style.display).toBe('none')

    await userEvent.click(toggle)
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    expect(previewWrap.style.display).not.toBe('none')
  })

  it('keeps a plain output label with no toggle for image stages', () => {
    const { container } = renderCard(
      makeState({ output: '/view?filename=x.png' }),
      { node: { id: 990002, widgets: [] } },
    )
    expect(container.querySelector('.output button[aria-expanded]')).toBeNull()
  })
})

describe('StageCard — preset bar', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    clearStageDefaultsCache()
    fetchStageDefaults.mockResolvedValue({ defaults: {} })
    listStagePresets.mockResolvedValue({ presets: [] })
  })

  it('renders the preset bar for nodes with hidden config widgets', async () => {
    fetchStageDefaults.mockResolvedValue({ defaults: { exposure: 0, temperature: 6500 } })
    listStagePresets.mockResolvedValue({ presets: [
      { id: 1, kind: 'ComfyTV.VideoColorStage', name: 'warm', config: { exposure: 0.5 }, created_at: null },
    ] })
    const { container } = renderCard(makeState(), {
      node: {
        comfyClass: 'ComfyTV.VideoColorStage',
        widgets: [{ name: 'exposure', value: 0 }, { name: 'temperature', value: 6500 }],
      },
    })
    await waitFor(() => {
      expect(container.querySelector('.ctv-preset-bar')).toBeInTheDocument()
    })
    expect(fetchStageDefaults).toHaveBeenCalledWith('ComfyTV.VideoColorStage')
    expect(container.querySelector('.ctv-preset-save')).toBeInTheDocument()
    expect(container.querySelector('.ctv-preset-reset')).toBeInTheDocument()
    expect(container.querySelector('.ctv-preset-delete')).toBeNull()
    expect(container.querySelector('.ctv-preset-bar')!.textContent).toContain('Custom')
  })

  it('hides the preset bar when the node type has no config widgets', async () => {
    const { container } = renderCard(makeState(), {
      node: { comfyClass: 'ComfyTV.ImagePickerStage', widgets: [] },
    })
    await waitFor(() => {
      expect(fetchStageDefaults).toHaveBeenCalledWith('ComfyTV.ImagePickerStage')
    })
    expect(container.querySelector('.ctv-preset-bar')).toBeNull()
  })

  it('hides the preset bar when there is no node', () => {
    const { container } = renderCard(makeState(), { node: undefined })
    expect(container.querySelector('.ctv-preset-bar')).toBeNull()
    expect(fetchStageDefaults).not.toHaveBeenCalled()
  })
})
