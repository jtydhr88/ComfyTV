import { uploadFile } from '@/director3d/host/api'
import { chooseFile } from '@/director3d/host/files'
import { t } from '@/director3d/host/i18n'
import { SPLAT_FORMATS, useSplat } from '@/director3d/three/splat'
import { addCharacterHere, addPropHere, commit } from '@/director3d/edit'
import { splatSpace } from '@/director3d/pano3d'
import { MODEL_FORMATS } from '@/director3d/presets'
import { scene, useDirector } from '@/director3d/store'

const ACCEPT = MODEL_FORMATS.map((f) => `.${f}`).join(',')
const SPLAT_ACCEPT = SPLAT_FORMATS.map((f) => `.${f}`).join(',')

const SPLAT_PROPS = ['x', 'y', 'z', 'scale_0', 'scale_1', 'scale_2', 'rot_0', 'rot_1', 'rot_2', 'rot_3', 'opacity']
const LARGE_SPLAT = 150 * 1024 * 1024

export function gaussianPly(header: string): boolean {
  const h = header.toLowerCase()
  const all = (props: string[]) => props.every((p) => new RegExp(`(?:^|\\n)property\\s+[^\\n\\r]*\\s${p}(?:\\s|$)`).test(h))
  const plain = all(SPLAT_PROPS) && (all(['f_dc_0', 'f_dc_1', 'f_dc_2']) || all(['red', 'green', 'blue']))
  const packed = h.includes('element chunk') && all(['packed_position', 'packed_rotation', 'packed_scale', 'packed_color'])
  return h.includes('ply') && h.includes('element vertex') && (plain || packed)
}

export async function splatFileOk(file: File, ext: string): Promise<boolean> {
  if (ext !== 'ply') return true
  const text = await file.slice(0, 262144).text().catch(() => '')
  const end = text.indexOf('end_header')
  return end >= 0 && gaussianPly(text.slice(0, end))
}

const loaded = () => new Promise<boolean>((resolve) => {
  if (!useSplat.getState().loading) return resolve(!useSplat.getState().failed)
  const stop = useSplat.subscribe((s) => {
    if (s.loading) return
    stop()
    resolve(!s.failed)
  })
})

async function addSplat(file: File, ext: string) {
  const { notify } = useDirector.getState()
  if (!(await splatFileOk(file, ext))) return notify(t('d3m.splat.notSplat'))
  const url = await upload(file, file.size >= LARGE_SPLAT ? t('d3m.splat.large') : undefined)
  if (!url) return
  const before = scene().environment.space
  commit({ ...scene(), environment: { ...scene().environment, space: splatSpace(url, file.name) } })
  if (await loaded()) return
  if (scene().environment.space?.url === url) commit({ ...scene(), environment: { ...scene().environment, space: before } })
  notify(t('d3m.splat.loadFailed'))
}

export async function upload(file: File, note?: string): Promise<string | null> {
  const { notify } = useDirector.getState()
  notify(note ?? t('d3.uploading'))
  try {
    return await uploadFile(file, file.name)
  } catch (e) {
    notify(t('d3.uploadFailed', e instanceof Error ? e.message : String(e)))
    return null
  }
}

export async function uploadModel(asCharacter: boolean) {
  const file = await chooseFile(asCharacter ? ACCEPT : `${ACCEPT},${SPLAT_ACCEPT}`)
  if (!file) return
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  const splat = !asCharacter && SPLAT_FORMATS.includes(ext)
  if (!MODEL_FORMATS.includes(ext) && !splat) return useDirector.getState().notify(t('d3.unsupportedModel', MODEL_FORMATS.join(' / ')))
  if (splat) return addSplat(file, ext)
  const url = await upload(file)
  if (!url) return
  const name = file.name
  if (asCharacter) addCharacterHere('mannequin', { modelUrl: url, modelName: name, useMannequin: false })
  else addPropHere('model', { modelUrl: url, modelName: name, label: name.replace(/\.[^.]+$/, '') })
}

export async function addImageBoard() {
  const file = await chooseFile('image/*')
  const imageUrl = file && (await upload(file))
  if (imageUrl) addPropHere('image_board', { imageUrl })
}
