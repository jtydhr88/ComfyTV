import { expect, it } from 'vitest'

import { MAIN_CAMERA_ID, newComposition } from '@/director3d/model'
import { addCamera, addCharacter, addEmptyObject } from '@/director3d/ops'
import { switchView, useDirector } from '@/director3d/store'

it('keeps the move tool while an empty object leads the selection', () => {
  const [a, person] = addCharacter(newComposition('Main'), 'mannequin')
  const [c, empty] = addEmptyObject(a)
  const s = useDirector.getState()
  s.open('n', c)
  s.select([person])
  s.setMode('rotate')
  expect(useDirector.getState().mode).toBe('rotate')
  s.select([empty])
  expect(useDirector.getState().mode).toBe('translate')
  s.setMode('scale')
  expect(useDirector.getState().mode).toBe('translate')
  s.select([empty, person])
  s.setMode('scale')
  expect(useDirector.getState().mode).toBe('scale')
})

it('the camera view selects the camera it looks through, and the way back lets go of it', () => {
  const [a, person] = addCharacter(newComposition('Main'), 'mannequin')
  const [c, side] = addCamera(a)
  const s = useDirector.getState()
  s.open('n', c)
  s.select([person])
  switchView('camera')
  expect(useDirector.getState()).toMatchObject({ view: 'camera', activeCamera: MAIN_CAMERA_ID, selected: [MAIN_CAMERA_ID] })
  switchView('director')
  expect(useDirector.getState()).toMatchObject({ view: 'director', selected: [] })
  s.select([person, side])
  switchView('camera')
  expect(useDirector.getState()).toMatchObject({ activeCamera: side, selected: [side] })
  s.select([person])
  switchView('director')
  expect(useDirector.getState().selected).toEqual([person])
})
