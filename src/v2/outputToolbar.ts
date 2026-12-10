import type { Component } from 'vue'

import type { ComfyNode } from '@/lib/comfyApp'
import { attachImageToolbar, isImageOutputKind } from '@/v2/imageToolbar'
import { createIslandGroup } from '@/v2/islands'
import { appendQueueSelectedButton } from '@/v2/queueSelectedButton'
import { el } from '@/v2/shellCommon'
import { syncSelectionToolbar } from '@/v2/shellChrome'
import LoaderActionsV2 from '@/v2/LoaderActionsV2.vue'
import MediaToolbarV2, { type MediaToolbarFlavor } from '@/v2/MediaToolbarV2.vue'
import type { StageKind, StageState } from '@/stores/stageStore'

export type { MediaToolbarFlavor }
export type VideoToolbarFlavor = 'video' | 'vfx'

export function isVideoOutputKind(kind: StageKind): boolean {
  return kind === 'video' || kind === 'video-picker'
}

export function isAudioOutputKind(kind: StageKind): boolean {
  return kind === 'audio' || kind === 'audio-picker'
}

export function hasOutputToolbar(kind: StageKind): boolean {
  return isImageOutputKind(kind) || isVideoOutputKind(kind) || isAudioOutputKind(kind)
}

export function attachOutputToolbar(
  node: ComfyNode,
  card: HTMLElement,
  kind: StageKind,
  state: StageState,
  onAction: (actionId: string, context?: any) => void,
  opts: { video?: VideoToolbarFlavor } = {},
) {
  if (isImageOutputKind(kind)) {
    const bar = attachImageToolbar(card, kind, state, onAction)
    if (bar) appendQueueSelectedButton(node, bar)
    return bar
  }
  const flavor: MediaToolbarFlavor | null = isVideoOutputKind(kind)
    ? (opts.video ?? 'video')
    : isAudioOutputKind(kind) ? 'audio' : null
  if (!flavor) return null
  return mountToolbar(node, card, MediaToolbarV2, { state, flavor, onAction })
}

export function attachModelLoaderToolbar(
  node: ComfyNode,
  card: HTMLElement,
  state: StageState,
  onAction: (actionId: string, context?: any) => void,
) {
  return mountToolbar(node, card, LoaderActionsV2, { state, onAction })
}

function mountToolbar(node: ComfyNode, card: HTMLElement, comp: Component, props: Record<string, unknown>) {
  const bar = el('div', 'v2-toolbar')
  const host = el('div', 'v2-toolbar__island')
  bar.appendChild(host)
  card.appendChild(bar)
  const islands = createIslandGroup()
  islands.mount(host, comp, props)
  appendQueueSelectedButton(node, bar)
  const buttons = new MutationObserver(syncSelectionToolbar)
  buttons.observe(host, { childList: true })

  const anyNode = node as any
  const prevRemoved = anyNode.onRemoved
  anyNode.onRemoved = function (...args: unknown[]) {
    buttons.disconnect()
    islands.unmountAll()
    prevRemoved?.apply(this, args)
  }
  return bar
}
