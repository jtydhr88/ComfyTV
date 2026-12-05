import { describe, expect, it } from 'vitest'

import { MAIN_CAMERA_ID, newCamera, newComposition, normalizeComposition, type CameraTrack } from '@/director3d/model'
import { newCameraTrack } from '@/director3d/timeline'

const track = (id: string, targetId: string): CameraTrack => ({ ...newCameraTrack(targetId, id, id), keyframes: [{ time: 1, fov: 30 }] })

describe('normalizeComposition', () => {
  const base = newComposition('Main')
  const side = newCamera('Side')
  const saved = (tracks: CameraTrack[], active: string | null) => ({ ...base, cameras: [...base.cameras, side], animation: { ...base.animation, cameraTracks: tracks, activeCameraTrackId: active } })

  it('keeps the active camera track only and moves it onto the main camera, as the original', () => {
    const tl = normalizeComposition(saved([track('a', MAIN_CAMERA_ID), track('b', side.id)], 'b'), 'Main').animation
    expect(tl.cameraTracks.map((tr) => [tr.id, tr.targetId, tr.keyframes])).toEqual([['b', MAIN_CAMERA_ID, [{ time: 1, fov: 30 }]]])
    expect(tl.activeCameraTrackId).toBe('b')
  })

  it('without an active track keeps the main camera track, else the first', () => {
    expect(normalizeComposition(saved([track('b', side.id), track('a', MAIN_CAMERA_ID)], null), 'Main').animation.cameraTracks.map((tr) => tr.id)).toEqual(['a'])
    const tl = normalizeComposition(saved([track('b', side.id), track('c', side.id)], 'gone'), 'Main').animation
    expect([tl.cameraTracks.map((tr) => [tr.id, tr.targetId]), tl.activeCameraTrackId]).toEqual([[['b', MAIN_CAMERA_ID]], 'b'])
    expect(normalizeComposition(saved([], 'gone'), 'Main').animation).toMatchObject({ cameraTracks: [], activeCameraTrackId: null })
  })
})
