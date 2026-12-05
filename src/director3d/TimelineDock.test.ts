import { mount } from '@vue/test-utils'
import * as THREE from 'three'
import { expect, it } from 'vitest'

import { t } from '@/director3d/host/i18n'
import type { DirectorEngine } from '@/director3d/engine'
import { newComposition } from '@/director3d/model'
import { useDirector } from '@/director3d/store'
import TimelineDock from '@/director3d/TimelineDock.vue'
import { useTimeline } from '@/director3d/timelineState'

it('shows times with two decimals or in ms, and holds the time box while playing', async () => {
  const engine = { canvas: document.createElement('canvas'), root: new THREE.Group(), invalidate: () => {} } as unknown as DirectorEngine
  useDirector.getState().open('n1', newComposition('Main'))
  useDirector.setState({ engine })
  useTimeline.getState().set({ time: 0, playing: false, ms: false })
  const host = mount(TimelineDock, { attachTo: document.body })
  const el = document.body
  const tick = () => host.vm.$nextTick()
  const boxes = () => [...el.querySelectorAll<HTMLInputElement>('.d3t-time input')].map((i) => i.value)
  expect(boxes()).toEqual(['0.00', '10.00'])
  useTimeline.getState().set({ playing: true, time: 1.5 })
  await tick()
  expect(boxes()[0]).toBe('0.00')
  useTimeline.getState().set({ playing: false })
  await tick()
  expect(boxes()[0]).toBe('1.50')
  ;[...el.querySelectorAll<HTMLButtonElement>('.d3t-time button')].find((b) => b.textContent?.trim() === t('d3t.unitSeconds'))!.click()
  await tick()
  expect(boxes()).toEqual(['1500', '10000'])
  expect(el.querySelector('.d3t-tick.is-major em')!.textContent).toBe('0s')
  host.unmount()
  useTimeline.getState().set({ ms: false, time: 0 })
  useDirector.setState({ engine: null })
})
