import type * as THREE from 'three'

import { canvasBlob } from '@/director3d/host/media'
import { CanvasCopy, fitRenderer } from '@/director3d/three/view'
import { cameraAt, type ScenePose } from '@/director3d/cameraPose'
import type { DirectorEngine } from '@/director3d/engine'

export type ShotSource = string | ScenePose
export type Overlay = 'none' | 'labels' | 'film'

export class ShotRenderer {
  private out = new CanvasCopy()

  constructor(private engine: DirectorEngine) {}

  private camera(from: ShotSource, width: number, height: number): THREE.PerspectiveCamera {
    const e = this.engine
    let camera: THREE.PerspectiveCamera
    if (typeof from === 'string') {
      const source = e.sync.cameras.get(from)?.camera ?? e.editorCamera
      camera = source.clone()
      source.getWorldPosition(camera.position)
      source.getWorldQuaternion(camera.quaternion)
    } else camera = cameraAt(from, e.root)
    camera.aspect = width / height
    camera.layers.set(0)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld(true)
    return camera
  }

  async prepare(from: ShotSource, width: number, height: number) {
    const splat = this.engine.splat
    if (splat.active) await splat.settle('shot', this.camera(from, width, height))
  }

  render(from: ShotSource, width: number, height: number, overlay: Overlay = 'labels'): HTMLCanvasElement {
    const e = this.engine
    const camera = this.camera(from, width, height)
    const r = e.renderer
    const labels = e.sync.labels
    const guides = [e.gizmo.helper, e.stage.grid, e.stage.axes]
    const shown = guides.map((o) => o.visible)
    e.sync.setLabels(labels && overlay !== 'none')
    e.gizmo.helper.visible = false
    e.stage.grid.visible = shown[1] && overlay === 'film'
    e.stage.axes.visible = shown[2] && overlay === 'film'
    fitRenderer(r, width, height)
    r.setViewport(0, 0, width, height)
    e.splat.use('shot')
    r.render(e.scene, camera)
    e.splat.use('view')
    guides.forEach((o, i) => { o.visible = shown[i] })
    e.sync.setLabels(labels)
    return this.out.copy(r.domElement, width, height)
  }

  async image(from: ShotSource, width: number, height: number, overlay: Overlay = 'labels'): Promise<Blob> {
    await this.prepare(from, width, height)
    return canvasBlob(this.render(from, width, height, overlay), 'image/jpeg', 0.92)
  }
}
