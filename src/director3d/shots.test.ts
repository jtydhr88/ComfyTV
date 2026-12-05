import { beforeEach, expect, it, vi } from 'vitest'

import { uploadFile } from '@/director3d/host/api'
import type { DirectorEngine } from '@/director3d/engine'
import { MAIN_CAMERA_ID, newComposition } from '@/director3d/model'
import { captureShot } from '@/director3d/shots'
import { scene, useDirector } from '@/director3d/store'

vi.mock('@/director3d/host/i18n', () => ({ t: (key: string) => key }))

vi.mock('@/director3d/host/api', async (original) => ({ ...(await original<typeof import('@/director3d/host/api')>()), uploadFile: vi.fn<() => Promise<string>>() }))

const upload = vi.mocked(uploadFile)
const view = { position: { x: 1, y: 2, z: 3 }, lookAt: { x: 0, y: 1, z: 0 }, fov: 40 }
const renderImage = vi.fn<(from: unknown, width: number, height: number) => Promise<Blob>>(() => Promise.resolve(new Blob(['x'])))

beforeEach(() => {
  upload.mockReset()
  renderImage.mockClear()
  useDirector.getState().open('n1', newComposition('Main'))
  const canvas = { clientWidth: 1000, clientHeight: 724 }
  useDirector.setState({ uploading: false, engine: { shots: { image: renderImage }, viewCamera: () => view, editorCamera: { fov: 40 }, canvas } as unknown as DirectorEngine })
})

it('a shot of the director view makes its camera only once the upload lands, then looks through it', async () => {
  let land = (_: string) => {}
  upload.mockReturnValue(new Promise((done) => { land = done }))
  const shot = captureShot(null)
  await vi.waitFor(() => expect(upload).toHaveBeenCalled())
  expect(renderImage).toHaveBeenCalledWith(expect.objectContaining({ position: view.position, fov: 40 }), 2276, 1280)
  expect(scene().cameras).toHaveLength(1)
  expect(useDirector.getState().uploading).toBe(true)
  land('/view?filename=a.jpg')
  await shot
  const cam = scene().cameras[1]
  expect(cam).toMatchObject({ position: view.position, lookAt: view.lookAt, fov: 40 })
  expect(cam.screenshots).toMatchObject([{ imageUrl: '/view?filename=a.jpg', cameraId: cam.id, label: 'shot-01' }])
  expect(useDirector.getState()).toMatchObject({ uploading: false, view: 'camera', activeCamera: cam.id, selected: [cam.id], tab: 'attrs' })
})

it('with a ratio the shot sees only the frame the original cuts from the whole view', async () => {
  upload.mockResolvedValue('/view?filename=b.jpg')
  useDirector.setState({ composition: { ...scene(), aspectRatio: 16 / 9 }, selected: [] })
  await captureShot(MAIN_CAMERA_ID)
  const from = renderImage.mock.calls[0][0] as { fov: number }
  expect(from.fov).toBeCloseTo(2 * Math.atan(Math.tan((25 * Math.PI) / 180) * (500 / 724)) * (180 / Math.PI), 6)
  expect(useDirector.getState()).toMatchObject({ selected: [], tab: 'attrs' })
})

it('a failed upload leaves nothing behind and says so', async () => {
  upload.mockRejectedValue(new Error('disk full'))
  const before = scene()
  await captureShot(null)
  expect(scene()).toBe(before)
  expect(useDirector.getState()).toMatchObject({ uploading: false, view: 'director', toast: 'd3.uploadFailed' })
})

it('a shot that lands after the editor closed touches nothing', async () => {
  let land = (_: string) => {}
  upload.mockReturnValue(new Promise((done) => { land = done }))
  const shot = captureShot(MAIN_CAMERA_ID)
  await vi.waitFor(() => expect(upload).toHaveBeenCalled())
  useDirector.getState().close()
  land('/view?filename=a.jpg')
  await expect(shot).resolves.toBeUndefined()
  expect(useDirector.getState().composition).toBeNull()
})

it('a second shot waits for the first', async () => {
  upload.mockReturnValue(new Promise(() => {}))
  void captureShot(MAIN_CAMERA_ID)
  await vi.waitFor(() => expect(upload).toHaveBeenCalledOnce())
  await captureShot(MAIN_CAMERA_ID)
  expect(renderImage).toHaveBeenCalledOnce()
})
