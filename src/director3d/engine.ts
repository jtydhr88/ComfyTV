import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

import { PanoramaSky } from '@/director3d/three/panoramaSky'
import { disposeObject } from '@/director3d/three/dispose'
import { acquireRenderer, releaseRenderer } from '@/director3d/three/renderer'
import { RenderLoop, WatchedSet } from '@/director3d/three/renderLoop'
import { SpaceController } from '@/director3d/three/space'
import { SplatSpace } from '@/director3d/three/splat'
import { CanvasCopy, fitRenderer } from '@/director3d/three/view'
import { holdPose, lookThrough, showView, type DrivenPose } from '@/director3d/editorView'
import { fly, flying } from '@/director3d/flight'
import { frameIn } from '@/director3d/framing'
import type { Sway } from '@/director3d/gait'
import { Gizmo, type TransformChange, type TransformMode } from '@/director3d/gizmo'
import { groundMoves } from '@/director3d/ground'
import { arrived } from '@/director3d/loaders'
import { SceneLights } from '@/director3d/lighting'
import { HELPER_LAYER } from '@/director3d/markers'
import { DEFAULT_SKY, type Composition, type JointAngles, type Vec3 } from '@/director3d/model'
import { ScenePointer } from '@/director3d/pointer'
import { ShotRenderer } from '@/director3d/shotRender'
import { groundSet } from '@/director3d/stage'
import { SceneSync } from '@/director3d/sync'

export { HELPER_LAYER } from '@/director3d/markers'
export type { TransformChange, TransformMode } from '@/director3d/gizmo'
export type { Overlay, ShotSource } from '@/director3d/shotRender'
export type { DrivenPose } from '@/director3d/editorView'

export type ViewMode = { kind: 'director' } | { kind: 'camera'; id: string }
export type Sampler = (c: Composition, time: number) => Composition

export interface EngineEvents {
  pick: (id: string | null, additive: boolean) => void
  pickMember: (id: string) => void
  transform: (changes: TransformChange[], transient: boolean) => void
  view: () => void
  modelFailed: () => void
}

export function shotSize(aspect: number | null): { width: number; height: number } {
  const ar = aspect ?? 16 / 9
  const width = Math.round(1280 * Math.min(ar, 2))
  return { width, height: Math.round(width / ar) }
}

const r3 = (n: number) => Math.round(n * 1000) / 1000
const plain = (v: THREE.Vector3): Vec3 => ({ x: r3(v.x), y: r3(v.y), z: r3(v.z) })

export class DirectorEngine {
  readonly renderer = acquireRenderer()
  private screen = new CanvasCopy()
  readonly canvas = this.screen.canvas
  readonly scene = new THREE.Scene()
  readonly root = new THREE.Group()
  readonly editorCamera = new THREE.PerspectiveCamera(50, 1, 0.1, 2000)
  readonly controls: OrbitControls
  readonly sync: SceneSync
  readonly gizmo: Gizmo
  private loop = new RenderLoop((dt) => this.tick(dt))
  readonly invalidate = this.loop.wake
  readonly keys = new WatchedSet<string>(this.invalidate)
  readonly frameHooks = new WatchedSet<(dt: number) => void>(this.invalidate)
  readonly onTurn = new Set<() => void>()
  private facing = new THREE.Quaternion()
  private resize = new ResizeObserver(this.invalidate)
  private density: MediaQueryList | null = null
  private driven: DrivenPose | null = null
  fast = false
  sampler: Sampler | null = null
  private time = 0
  composition: Composition | null = null
  private events: Partial<EngineEvents>
  private host: HTMLElement
  private sky: PanoramaSky
  private lights: SceneLights
  private skyHolder = new THREE.Group()
  readonly stage = groundSet()
  private space: THREE.Object3D | null = null
  private spaceView = new SpaceController(this)
  readonly splat: SplatSpace
  view: ViewMode = { kind: 'director' }
  private aspect: number | null = null
  private selection: string[] = []
  private mode: TransformMode = 'translate'
  private dragFrom = new Map<string, Vec3>()
  readonly shots = new ShotRenderer(this)
  readonly pointer: ScenePointer

  constructor(host: HTMLElement, events: Partial<EngineEvents> = {}) {
    this.host = host
    this.events = events
    host.appendChild(this.canvas)
    this.scene.background = new THREE.Color(DEFAULT_SKY)
    this.root.name = 'SceneContentRoot'
    this.scene.add(this.root, this.skyHolder)
    this.sky = new PanoramaSky(this.skyHolder, this.changed)
    this.lights = new SceneLights(this.scene)
    this.root.add(this.stage.ground, this.stage.grid, this.stage.axes)
    this.editorCamera.layers.enable(HELPER_LAYER)
    this.controls = new OrbitControls(this.editorCamera, this.canvas)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.08
    this.controls.addEventListener('change', this.changed)
    this.sync = new SceneSync(this.root, this.changed, () => this.events.modelFailed?.())
    this.splat = new SplatSpace(this.scene, this.root, this.renderer, this.changed)
    this.gizmo = new Gizmo(
      this.editorCamera,
      this.canvas,
      this.root,
      (changes, transient) => this.events.transform?.(this.grounded(changes), transient),
      (on) => this.dragStarted(on),
    )
    this.gizmo.controls.addEventListener('change', this.invalidate)
    this.scene.add(this.gizmo.helper)
    this.resetView()
    this.pointer = new ScenePointer(this, events)
    this.resize.observe(host)
    this.watchRatio()
    arrived.add(this.invalidate)
    this.invalidate()
  }

  private watchRatio = () => {
    this.density?.removeEventListener('change', this.watchRatio)
    this.density = matchMedia(`(resolution: ${devicePixelRatio}dppx)`)
    this.density.addEventListener('change', this.watchRatio)
    this.invalidate()
  }

  private changed = () => {
    this.invalidate()
    this.events.view?.()
  }

  private get scale() {
    return this.composition?.environment.sceneScale ?? 3
  }

  toLocal(v: THREE.Vector3): Vec3 {
    return plain(this.root.worldToLocal(v.clone()))
  }

  applyComposition(c: Composition) {
    const first = !this.composition
    this.composition = c
    const env = c.environment
    this.root.scale.setScalar(env.sceneScale)
    this.root.position.set(env.sceneTranslation.x, env.sceneTranslation.y, env.sceneTranslation.z)
    this.root.rotation.set(...([env.sceneRotation.x, env.sceneRotation.y, env.sceneRotation.z].map((d) => THREE.MathUtils.degToRad(d)) as [number, number, number]))
    this.root.updateMatrixWorld(true)
    ;(this.scene.background as THREE.Color).set(env.skyColor || DEFAULT_SKY)
    this.lights.apply(env.lighting)
    const { ground, grid, axes } = this.stage
    grid.visible = axes.visible = env.groundVisible
    ground.visible = env.groundVisible && env.groundOpacity > 0.01
    ground.material.opacity = env.groundOpacity
    ground.position.y = grid.position.y = axes.position.y = env.groundHeight
    this.sky.set(env.panoramaUrl, env.panoramaRotationY, env.panoramaRadius)
    const space = env.space
    void this.spaceView.sync(space?.kind === 'mesh' ? space : undefined)
    if (space?.kind === 'splat') {
      void this.splat.attach('view')
      void this.splat.load(space.url, space.name, space.shDegree)
      this.splat.setTransform(space.position, space.rotation, space.scale)
    } else this.splat.unload()
    this.sync.aspect = this.frameAspect()
    this.sync.apply(this.sampler ? this.sampler(c, this.time) : c)
    if (first) this.resetView()
    this.attachGizmo()
    if (this.view.kind === 'camera' && !this.gizmo.dragging) lookThrough(this, this.view.id)
    this.invalidate()
  }

  setSnap(on: boolean) {
    this.gizmo.setSnap(on)
  }

  setLabels(on: boolean) {
    this.sync.setLabels(on)
    this.invalidate()
  }

  setPose(id: string, angles: JointAngles, sway?: Sway) {
    this.sync.setPose(id, angles)
    this.sync.characters.get(id)?.rig?.sway(sway)
    this.invalidate()
  }

  showJoints(id: string | null) {
    this.sync.showJoints(id)
    this.invalidate()
  }

  setSelection(ids: string[]) {
    this.selection = ids
    this.sync.setSelected(ids)
    this.attachGizmo()
    this.invalidate()
  }

  private locked(id: string) {
    const c = this.composition
    return !!c && [...c.characters, ...c.props, ...c.cameras, ...c.emptyObjects].some((e) => e.id === id && e.locked)
  }

  private attachGizmo() {
    const ids = this.selection.filter((id) => !(this.view.kind === 'camera' && this.view.id === id))
    const free = ids.length > 1 && ids.some((id) => this.locked(id)) ? [] : ids.filter((id) => !this.locked(id))
    this.gizmo.attach(free.map((id) => ({ id, object: this.sync.objectOf(id)! })).filter((o) => o.object))
  }

  setTransformMode(mode: TransformMode) {
    this.mode = mode
    this.gizmo.setMode(mode)
    this.invalidate()
  }

  setView(mode: ViewMode) {
    if (mode.kind === this.view.kind && (mode.kind === 'director' || mode.id === (this.view as { id: string }).id)) return
    this.view = mode
    const free = mode.kind === 'director'
    Object.assign(this.controls, { enableDamping: free, enableRotate: free, enableZoom: free, enablePan: free })
    if (mode.kind === 'camera') lookThrough(this, mode.id)
    this.editorCamera.layers[mode.kind === 'camera' ? 'disable' : 'enable'](HELPER_LAYER)
    this.attachGizmo()
    this.invalidate()
  }

  setAspect(ratio: number | null) {
    if (ratio === this.aspect) return
    this.aspect = ratio
    this.sync.aspect = this.frameAspect()
    if (this.composition) this.sync.apply(this.composition)
    this.invalidate()
  }

  private frameAspect() {
    return this.aspect ?? this.host.clientWidth / Math.max(this.host.clientHeight, 1)
  }

  private resetView() {
    showView(this, 'start')
    this.controls.minDistance = 1
    this.controls.maxDistance = 60 * Math.max(this.scale / 3, 1)
    this.controls.update()
  }

  viewCamera(): { position: Vec3; lookAt: Vec3; fov: number } {
    return { position: this.toLocal(this.editorCamera.position), lookAt: this.toLocal(this.controls.target), fov: Math.round(this.editorCamera.fov * 10) / 10 }
  }

  guideRect() {
    return frameIn(this.host.clientWidth, this.host.clientHeight, this.aspect)
  }

  sampleAt(time: number) {
    this.time = time
    if (this.composition) this.applyComposition(this.composition)
  }

  async whenLoaded(): Promise<void> {
    await Promise.all(this.sync.loading)
  }

  setPanorama(url: string, rotationY: number, radius: number) {
    this.sky.set(url, rotationY, radius)
    this.invalidate()
  }

  setSpace(object: THREE.Object3D | null) {
    this.space?.removeFromParent()
    this.space = object
    if (object) this.root.add(object)
    this.skyHolder.visible = !object
    this.invalidate()
  }

  private dragStarted(on: boolean) {
    this.controls.enabled = !on
    if (!on) return
    const axis = this.gizmo.controls.axis
    const across = this.mode === 'translate' && !!axis && !axis.includes('Y')
    this.dragFrom = new Map(across ? this.selection.flatMap((id) => {
      const o = this.sync.objectOf(id)
      return o ? [[id, plain(o.position)] as const] : []
    }) : [])
  }

  private grounded(changes: TransformChange[]): TransformChange[] {
    const c = this.composition
    return c && this.dragFrom.size ? groundMoves(c, changes, (x, z, y) => this.groundAt(x, z, y), (id) => this.dragFrom.get(id)) : changes
  }

  groundAt(x: number, z: number, y = 0): number | null {
    return this.splat.active ? this.splat.groundAt(x, z) : this.spaceView.groundAt(x, z, y)
  }

  private fly(dt: number) {
    if (!flying(this.keys)) return
    fly(this.editorCamera, this.controls.target, this.keys, (this.fast ? 12 : 4) * this.scale * dt)
    this.events.view?.()
  }

  private render() {
    const ratio = Math.min(devicePixelRatio, 2)
    const [width, height] = [Math.floor(this.host.clientWidth * ratio), Math.floor(this.host.clientHeight * ratio)]
    fitRenderer(this.renderer, width, height)
    this.renderer.setViewport(0, 0, width, height)
    this.editorCamera.aspect = width / Math.max(height, 1)
    this.editorCamera.updateProjectionMatrix()
    this.renderer.render(this.scene, this.editorCamera)
    this.screen.copy(this.renderer.domElement, width, height)
  }

  drive(pose: DrivenPose | null) {
    this.driven = pose
    this.controls.enabled = !pose
    this.invalidate()
  }

  private tick(dt: number): boolean {
    this.fly(dt)
    for (const hook of this.frameHooks) hook(dt)
    if (this.driven) holdPose(this, this.driven)
    else this.controls.update()
    this.render()
    if (!this.facing.equals(this.editorCamera.quaternion)) {
      this.facing.copy(this.editorCamera.quaternion)
      for (const turn of this.onTurn) turn()
    }
    return flying(this.keys) || this.frameHooks.size > 0 || !!this.driven
  }

  dispose() {
    this.loop.stop()
    this.resize.disconnect()
    this.density?.removeEventListener('change', this.watchRatio)
    arrived.delete(this.invalidate)
    this.pointer.dispose()
    this.gizmo.dispose()
    this.controls.dispose()
    this.sync.dispose()
    this.sky.dispose()
    this.spaceView.dispose()
    this.splat.dispose()
    disposeObject(this.scene)
    releaseRenderer(this.renderer)
    this.canvas.remove()
  }
}
