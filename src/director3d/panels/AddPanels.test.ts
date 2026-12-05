import { expect, it, vi } from 'vitest'

import { t } from '@/director3d/host/i18n'
import { useDirector } from '@/director3d/store'
import { gaussianPly, splatFileOk, upload } from '@/director3d/panels/AddPanels'

vi.mock('@/director3d/host/api', async (original) => ({
  ...(await original<typeof import('@/director3d/host/api')>()),
  uploadFile: vi.fn<() => Promise<string>>(() => Promise.reject(new Error('disk full'))),
}))

it('tells the user when an upload fails instead of going quiet', async () => {
  expect(await upload(new File(['x'], 'chair.glb'))).toBeNull()
  expect(useDirector.getState().toast).toBe(t('d3.uploadFailed', 'disk full'))
})

const props = (names: string[]) => names.map((n) => `property float ${n}`).join('\n')
const SPLAT = ['x', 'y', 'z', 'scale_0', 'scale_1', 'scale_2', 'rot_0', 'rot_1', 'rot_2', 'rot_3', 'opacity']

it('tells a gaussian splat PLY from a plain point cloud', () => {
  expect(gaussianPly(`ply\nformat binary_little_endian 1.0\nelement vertex 10\n${props([...SPLAT, 'f_dc_0', 'f_dc_1', 'f_dc_2'])}\n`)).toBe(true)
  expect(gaussianPly(`ply\nelement vertex 10\n${props([...SPLAT, 'red', 'green', 'blue'])}\n`)).toBe(true)
  expect(gaussianPly(`ply\nelement chunk 2\nelement vertex 10\n${props(['packed_position', 'packed_rotation', 'packed_scale', 'packed_color'])}\n`)).toBe(true)
  expect(gaussianPly(`ply\nelement vertex 10\n${props(['x', 'y', 'z', 'red', 'green', 'blue'])}\n`)).toBe(false)
})

it('reads the PLY header before uploading and lets other splat formats through', async () => {
  const head = `ply\nelement vertex 1\n${props([...SPLAT, 'f_dc_0', 'f_dc_1', 'f_dc_2'])}\nend_header\n`
  expect(await splatFileOk(new File([head], 'room.ply'), 'ply')).toBe(true)
  expect(await splatFileOk(new File(['ply\nelement vertex 1\nproperty float x\nend_header\n'], 'cloud.ply'), 'ply')).toBe(false)
  expect(await splatFileOk(new File(['no header'], 'room.ply'), 'ply')).toBe(false)
  expect(await splatFileOk(new File(['x'], 'room.spz'), 'spz')).toBe(true)
})
