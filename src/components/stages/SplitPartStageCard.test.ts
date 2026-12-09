import { fireEvent, screen } from '@testing-library/vue'
import { describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'

import { renderWithPlugins } from '@/__tests__/renderHelpers'
import type { StageState } from '@/stores/stageStore'

vi.mock('@/components/widgets/PartAnnotationCanvas.vue', () => ({
  default: { name: 'PartAnnotationCanvas', template: '<div />' },
}))

vi.mock('@/composables/stages/useSplitPartPrompts', () => ({
  useSplitPartPrompts: () => ({
    sourceImageUrl: ref(''),
    tool: ref('point-pos'),
    parts: ref([]),
    activePartId: ref(null),
    addPoint: vi.fn(),
    addBox: vi.fn(),
    startNewGroup: vi.fn(),
    removePart: vi.fn(),
    clearParts: vi.fn(),
  }),
}))

vi.mock('@/components/stages/StageCard.vue', () => ({
  default: {
    name: 'StageCard',
    props: { hideOutput: Boolean },
    template: '<div data-testid="stage-card" :data-hide-output="String(hideOutput)" />',
  },
}))

vi.mock('@/components/stages/ValuePreview.vue', () => ({
  default: {
    name: 'ValuePreview',
    props: ['type', 'content', 'selectedIndex', 'clickMode'],
    emits: ['item-click', 'load-asset'],
    template: `<button data-testid="parts" :data-type="type" :data-content="content"
      @click="$emit('item-click', { index: '2', imageUrl: '/view?filename=p2.png' })" />`,
  },
}))

import SplitPartStageCard from './SplitPartStageCard.vue'

function renderCard(output: string | null) {
  const onAction = vi.fn()
  const state = {
    kind: 'image-batch', variant: 'generator', outputType: 'COMFYTV_IMAGES',
    output, outputs: [output], running: false, inputs: [], mainPrompt: '',
  } as unknown as StageState
  renderWithPlugins(SplitPartStageCard, {
    props: {
      state, node: { widgets: [] } as any,
      onRunRequest: vi.fn(), onCancelRequest: vi.fn(), onDisconnect: vi.fn(), onAction,
    },
  })
  return onAction
}

describe('SplitPartStageCard', () => {
  it('shows the produced parts on the card and picks one on click', async () => {
    const output = JSON.stringify({ images: [{ image_url: '/view?filename=p1.png' }, { image_url: '/view?filename=p2.png' }] })
    const onAction = renderCard(output)
    const parts = screen.getByTestId('parts')
    expect(parts.dataset.type).toBe('COMFYTV_IMAGES')
    expect(parts.dataset.content).toBe(output)
    expect(screen.getByTestId('stage-card').dataset.hideOutput).toBe('true')
    await fireEvent.click(parts)
    expect(onAction).toHaveBeenCalledWith('pick-item', { index: '2', imageUrl: '/view?filename=p2.png' })
  })

  it('shows no parts area before the first run', () => {
    renderCard(null)
    expect(screen.queryByTestId('parts')).toBeNull()
  })
})
