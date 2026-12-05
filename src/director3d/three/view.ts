import type * as THREE from 'three'

export function fitRenderer(renderer: THREE.WebGLRenderer, width: number, height: number) {
  const c = renderer.domElement
  if (c.width !== width || c.height !== height) renderer.setSize(width, height, false)
}

export class CanvasCopy {
  readonly canvas = document.createElement('canvas')
  private pen = this.canvas.getContext('2d')!

  copy(source: HTMLCanvasElement, width: number, height: number): HTMLCanvasElement {
    if (this.canvas.width !== width || this.canvas.height !== height) Object.assign(this.canvas, { width, height })
    if (!width || !height) return this.canvas
    this.pen.globalCompositeOperation = 'copy'
    this.pen.drawImage(source, 0, source.height - height, width, height, 0, 0, width, height)
    return this.canvas
  }
}
