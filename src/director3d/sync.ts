import * as THREE from 'three'

import { disposeObject, shared } from '@/director3d/three/dispose'
import { cameraPose } from '@/director3d/cameraPose'
import { isLight, updateLight } from '@/director3d/lighting'
import { formatOf, loadModel, loadScene } from '@/director3d/loaders'
import { CAMERA_COLOR, cameraMarker, emptyMarker, jointDot, makeLabel, ringAround, selectionRing, updateFrustum } from '@/director3d/markers'
import type { BoneAdjustments, Camera, Character, Composition, EmptyObject, JointAngles, Prop, Vec3 } from '@/director3d/model'
import { bodyPreset, DEFAULT_PROP_COLOR } from '@/director3d/presets'
import { buildProp } from '@/director3d/props'
import { loadHuman, Rig } from '@/director3d/rig'
import { seatUnder } from '@/director3d/seating'
import { mediaSrc } from '@/utils/mediaSrc'

const D2R = THREE.MathUtils.DEG2RAD
const LABEL_HEIGHT = 1.75 + 0.14

interface Entry { id: string; key: string; group: THREE.Group; ring?: THREE.Mesh }
interface CharacterEntry extends Entry {
  rig: Rig | null; label: THREE.Sprite | null; ring: THREE.Mesh; angles: JointAngles; bones?: BoneAdjustments; color: string; posed: boolean; shadow: boolean
  seat?: number
}
interface CameraEntry extends Entry { camera: THREE.PerspectiveCamera; marker: THREE.Group; label: THREE.Sprite }

const place = (o: THREE.Object3D, p: Vec3, r?: Vec3, s?: Vec3, k = 1) => {
  o.position.set(p.x, p.y, p.z)
  if (r) o.rotation.set(r.x * D2R, r.y * D2R, r.z * D2R)
  if (s) o.scale.set(s.x * k, s.y * k, s.z * k)
}


export class SceneSync {
  readonly characters = new Map<string, CharacterEntry>()
  readonly loading = new Set<Promise<void>>()
  readonly props = new Map<string, Entry>()
  readonly cameras = new Map<string, CameraEntry>()
  readonly empties = new Map<string, Entry>()
  labels = true
  aspect = 16 / 9
  private composition: Composition | null = null
  private textures = new Map<string, THREE.Texture>()
  private dots: THREE.Mesh[] = []
  private posing: string | null = null

  constructor(private root: THREE.Object3D, private changed: () => void, private failed: () => void) {}

  apply(c: Composition) {
    this.composition = c
    this.reconcile(
      this.characters,
      c.characters,
      (e) => `${e.bodyType}|${e.modelUrl ?? ''}|${e.animalType ?? ''}`,
      (e, key) => this.makeCharacter(e, key),
      (entry, e) => this.updateCharacter(entry as CharacterEntry, e),
    )
    this.reconcile(this.props, c.props, (e) => `${e.assetId}|${e.modelUrl ?? ''}|${e.imageUrl ?? ''}`, (e, key) => this.makeProp(e, key), (entry, e) => this.updateProp(entry, e))
    this.reconcile(this.empties, c.emptyObjects, () => 'empty', (e, key) => this.makeEmpty(e, key), (entry, e) => {
      place(entry.group, e.position)
      entry.group.visible = e.visible !== false
    })
    this.reconcile(this.cameras, c.cameras, (e) => e.label, (e, key) => this.makeCamera(e, key), (entry, e) => this.updateCamera(entry as CameraEntry, e))
  }

  private reconcile<T extends { id: string }, E extends Entry>(map: Map<string, E>, list: T[], keyOf: (e: T) => string, make: (e: T, key: string) => E, update: (entry: E, e: T) => void) {
    const live = new Set(list.map((e) => e.id))
    for (const [id, entry] of map) {
      if (live.has(id)) continue
      this.drop(entry)
      map.delete(id)
    }
    for (const e of list) {
      const key = keyOf(e)
      let entry = map.get(e.id)
      if (entry && entry.key !== key) {
        this.drop(entry)
        entry = undefined
      }
      if (!entry) {
        entry = make(e, key)
        entry.group.userData.entityId = e.id
        this.root.add(entry.group)
        map.set(e.id, entry)
      }
      update(entry, e)
    }
  }

  private drop(entry: Entry) {
    entry.group.removeFromParent()
    disposeObject(entry.group)
    ;(entry as Partial<CharacterEntry>).rig?.dispose()
  }

  private makeCharacter(e: Character, key: string): CharacterEntry {
    const group = new THREE.Group()
    const ring = selectionRing(0.45)
    ring.visible = false
    group.add(ring)
    const entry: CharacterEntry = {
      id: e.id, key, group, rig: null, label: null, ring, angles: e.jointAngles, bones: e.boneAdjustments, color: e.color, posed: !e.samSkinnedMesh, shadow: e.shadowEnabled,
    }
    const uploaded = e.modelUrl && !e.samSkinnedMesh ? e.modelUrl : e.samSkinnedMesh?.url
    const format = e.samSkinnedMesh?.format ?? (formatOf(e.modelName ?? uploaded ?? '') || 'glb')
    const template = uploaded ? loadScene(uploaded, format).catch(() => { this.failed(); return null }) : loadHuman(bodyPreset(e.bodyType).model)
    const loaded = template.then((t) => {
      if (this.characters.get(e.id) !== entry) return
      entry.rig = new Rig(t, uploaded ? { ...bodyPreset('mannequin'), model: '' } : bodyPreset(e.bodyType), !uploaded, entry.posed)
      entry.rig.setColor(entry.color)
      this.repose(entry)
      entry.rig.object.userData.entityId = e.id
      group.add(entry.rig.object)
      this.shade(entry)
      if (this.posing === e.id) this.showJoints(e.id)
      this.changed()
    })
    this.loading.add(loaded)
    void loaded.finally(() => this.loading.delete(loaded))
    return entry
  }

  private updateCharacter(entry: CharacterEntry, e: Character) {
    place(entry.group, e.position, e.rotation, e.scale, e.uniformScale)
    const top = seatUnder(e, this.composition?.props ?? [])
    const seat = top === undefined ? undefined : (top - e.position.y) / entry.group.scale.y
    entry.group.visible = e.visible
    entry.color = e.color
    entry.rig?.setColor(e.color)
    if (entry.angles !== e.jointAngles || entry.bones !== e.boneAdjustments || entry.seat !== seat) {
      entry.angles = e.jointAngles
      entry.bones = e.boneAdjustments
      entry.seat = seat
      this.repose(entry)
    }
    if (entry.shadow !== e.shadowEnabled) {
      entry.shadow = e.shadowEnabled
      this.shade(entry)
    }
    if (entry.label?.userData.text !== e.label) {
      if (entry.label) disposeObject(entry.label.removeFromParent())
      entry.label = makeLabel(e.label)
      entry.label.position.y = LABEL_HEIGHT
      entry.group.add(entry.label)
    }
    entry.label.visible = this.labels
  }

  private shade(entry: CharacterEntry) {
    entry.group.traverse((o) => { o.castShadow = (o as THREE.Mesh).isMesh && entry.shadow })
  }

  setPose(id: string, angles: JointAngles) {
    const entry = this.characters.get(id)
    if (!entry) return
    entry.angles = angles
    this.repose(entry)
  }

  private repose(entry: CharacterEntry) {
    if (entry.posed) entry.rig?.pose(entry.angles, entry.bones, entry.seat)
    else entry.rig?.adjust(entry.bones)
  }

  boneNames(id: string): string[] {
    return this.characters.get(id)?.rig?.boneNames() ?? []
  }

  private makeProp(e: Prop, key: string): Entry {
    const group = new THREE.Group()
    const material = new THREE.MeshStandardMaterial({ color: e.color ?? DEFAULT_PROP_COLOR, roughness: 0.7 })
    group.userData.material = material
    const texture = e.assetId === 'image_board' && e.imageUrl ? this.texture(e.imageUrl) : undefined
    group.add(buildProp(e.assetId, material, texture))
    const entry = { id: e.id, key, group }
    if (e.modelUrl) {
      void loadModel(e.modelUrl, formatOf(e.modelName ?? e.modelUrl)).then((model) => {
        if (this.props.get(e.id) !== entry) return disposeObject(model)
        group.add(model)
        this.changed()
      }, () => {
        if (this.props.get(e.id) !== entry) return
        group.add(buildProp('mesh_cube', material))
        this.failed()
      })
    }
    return entry
  }

  private texture(url: string): THREE.Texture {
    let t = this.textures.get(url)
    if (!t) {
      t = new THREE.TextureLoader().load(mediaSrc(url), () => this.changed())
      t.colorSpace = THREE.SRGBColorSpace
      shared.add(t)
      this.textures.set(url, t)
    }
    return t
  }

  private updateProp(entry: Entry, e: Prop) {
    place(entry.group, e.position, e.rotation, e.scale, e.uniformScale)
    entry.group.visible = e.visible
    ;(entry.group.userData.material as THREE.MeshStandardMaterial).color.set(e.color ?? DEFAULT_PROP_COLOR)
    if (isLight(e.assetId)) updateLight(entry.group, e, this.root.scale.x)
  }

  private makeEmpty(e: EmptyObject, key: string): Entry {
    const group = new THREE.Group()
    group.add(emptyMarker())
    return { id: e.id, key, group }
  }

  private makeCamera(e: Camera, key: string): CameraEntry {
    const group = new THREE.Group()
    const camera = new THREE.PerspectiveCamera(e.fov, this.aspect, 0.05, 2000)
    const marker = cameraMarker()
    const label = makeLabel(e.label, 0.14, '#aaddff')
    label.position.y = 0.48
    marker.add(label)
    label.layers.set(1)
    label.visible = this.labels
    group.add(camera, marker)
    return { id: e.id, key, group, camera, marker, label }
  }

  private updateCamera(entry: CameraEntry, e: Camera) {
    const pose = cameraPose(this.composition!, e)
    entry.group.position.copy(pose.position)
    entry.group.quaternion.copy(pose.quaternion)
    entry.camera.fov = e.fov
    entry.camera.zoom = e.zoom
    entry.camera.aspect = this.aspect
    entry.camera.updateProjectionMatrix()
    entry.group.visible = e.visible
    updateFrustum(entry.marker, e.fov, this.aspect)
  }

  objectOf(id: string): THREE.Object3D | null {
    return (this.characters.get(id) ?? this.props.get(id) ?? this.cameras.get(id) ?? this.empties.get(id))?.group ?? null
  }

  setSelected(ids: string[]) {
    for (const [id, entry] of this.characters) entry.ring.visible = ids.includes(id)
    for (const [id, entry] of [...this.props, ...this.empties]) {
      if (ids.includes(id)) entry.ring = ringAround(entry.group, entry.ring)
      else if (entry.ring) entry.ring.visible = false
    }
    for (const [id, entry] of this.cameras) {
      const m = (entry.marker.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial
      m.color.set(ids.includes(id) ? '#5ddcff' : CAMERA_COLOR)
    }
  }

  setLabels(on: boolean) {
    this.labels = on
    for (const entry of [...this.characters.values(), ...this.cameras.values()]) if (entry.label) entry.label.visible = on
  }

  showJoints(id: string | null) {
    this.posing = id
    for (const d of this.dots) disposeObject(d.removeFromParent()!)
    this.dots = []
    const rig = id ? this.characters.get(id)?.rig : null
    if (!rig) return
    for (const bone of rig.jointBones()) {
      const dot = jointDot()
      bone.add(dot)
      dot.scale.setScalar(1 / bone.getWorldScale(new THREE.Vector3()).x)
      this.dots.push(dot)
    }
  }

  dispose() {
    for (const map of [this.characters, this.props, this.cameras, this.empties] as Map<string, Entry>[]) for (const entry of map.values()) this.drop(entry)
    for (const t of this.textures.values()) t.dispose()
  }
}
