import type { Composition } from '@/director3d/model'

export const removeShot = (c: Composition, cameraId: string, shotId: string): Composition =>
  ({ ...c, cameras: c.cameras.map((e) => (e.id === cameraId ? { ...e, screenshots: e.screenshots.filter((s) => s.id !== shotId) } : e)) })

export const clearShots = (c: Composition): Composition => ({ ...c, cameras: c.cameras.map((e) => ({ ...e, screenshots: [] })) })
