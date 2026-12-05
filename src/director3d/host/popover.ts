export const GAP = 8
export const MARGIN = 12

const BASE_LAYER = 1000

export function layerAbove(el: Element | null): number | undefined {
  let top = 0
  for (let e = el; e; e = e.parentElement) top = Math.max(top, Number(getComputedStyle(e).zIndex) || 0)
  return top >= BASE_LAYER ? top + 1 : undefined
}

export function pointPlace(x: number, y: number, width: number, height: number, vw: number, vh: number): { left: number; top: number } {
  const top = y + height > vh - MARGIN ? y - height : y
  return { left: Math.max(MARGIN, Math.min(x, vw - width - MARGIN)), top: Math.max(MARGIN, Math.min(top, vh - height - MARGIN)) }
}

export const portalTarget = (): HTMLElement => document.querySelector<HTMLElement>('.d3-portal') ?? document.body
