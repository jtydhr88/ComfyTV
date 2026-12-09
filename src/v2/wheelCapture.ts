import type { Ref } from 'vue'

const SCROLLABLE_OVERFLOW = /(auto|scroll|overlay)/

export function isTextEntry(el: Element | null): boolean {
  if (!el) return false
  return el.tagName === 'TEXTAREA' || el.tagName === 'INPUT' || el.tagName === 'SELECT' || (el as HTMLElement).isContentEditable
}

export function useHoverFocus(target: Ref<HTMLElement | null>) {
  let held = false
  let previous: HTMLElement | null = null
  function focusRoll(): void {
    const el = target.value
    if (!el || el.contains(document.activeElement) || isTextEntry(document.activeElement)) return
    previous = document.activeElement as HTMLElement | null
    el.focus({ preventScroll: true })
    held = true
  }
  function claimRoll(): void {
    held = false
    previous = null
  }
  function releaseRoll(): void {
    const active = document.activeElement as HTMLElement | null
    if (held && active && target.value?.contains(active)) {
      if (previous?.isConnected && previous !== document.body) previous.focus({ preventScroll: true })
      if (target.value?.contains(document.activeElement)) active.blur()
    }
    held = false
    previous = null
  }
  return { focusRoll, claimRoll, releaseRoll }
}

function findScrollable(start: HTMLElement | null, root: HTMLElement): HTMLElement | null {
  let el = start
  while (el) {
    if (el.scrollHeight > el.clientHeight + 1 && SCROLLABLE_OVERFLOW.test(getComputedStyle(el).overflowY)) return el
    if (el === root) return null
    el = el.parentElement
  }
  return null
}

export function bindWheelCapture(root: HTMLElement) {
  let held: HTMLElement | null = null
  root.addEventListener('pointerover', (e) => {
    const target = e.target as HTMLElement
    const el = target.closest('[data-hover-focus]') ? null : findScrollable(target, root)
    if (held && held !== el && document.activeElement === held) held.blur()
    held = null
    if (!el) return
    if (el.dataset.captureWheel !== 'true') {
      el.dataset.captureWheel = 'true'
      if (!isTextEntry(el) && !el.hasAttribute('tabindex')) el.tabIndex = -1
    }
    if (isTextEntry(el)) return
    if (el.contains(document.activeElement)) return
    if (isTextEntry(document.activeElement)) return
    el.focus({ preventScroll: true })
    held = el
  })
  root.addEventListener('pointerleave', () => {
    if (held && document.activeElement === held) held.blur()
    held = null
  })
}
