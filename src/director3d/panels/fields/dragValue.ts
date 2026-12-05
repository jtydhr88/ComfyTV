export const dragValue = (start: number, dx: number, step: number, shift: boolean, alt: boolean) => Number((start + dx * step * (shift ? 10 : alt ? 0.1 : 1)).toFixed(2))
