import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import { t } from '@/director3d/host/i18n'
import { compile } from '@/director3d/agent/compile'
import { validate } from '@/director3d/agent/validate'
import MotionTab from '@/director3d/MotionTab.vue'
import { openTab } from '@/director3d/motionTabs'
import { MAIN_CAMERA_ID, newComposition, type Composition } from '@/director3d/model'
import Properties from '@/director3d/panels/Properties.vue'
import { attachPath } from '@/director3d/pathBind'
import { useDirector } from '@/director3d/store'
import { useTimeline } from '@/director3d/timelineState'

const scene = (): Composition => {
  const commands = [{ op: 'add_prop', ref: 'a', asset: 'cube', at: { x: 0, z: 0.5 } }, { op: 'add_prop', ref: 'b', asset: 'cube', at: { x: 0.5, z: 0.5 } }]
  return compile(validate({ commands }), newComposition('Main'), {}).composition
}

describe('the motion tab', () => {
  it('picks the path for editing on the way in and lets go of it on the way out', () => {
    const base = scene()
    const c = attachPath(base, base.props[0].id, 'line', undefined, 'Camera', 'Line')
    const [a, b] = [c.props[0].id, c.props[1].id]
    useDirector.getState().open('n1', c)
    useDirector.getState().select([a])
    openTab(a, 'motion')
    expect(useTimeline.getState().picked).toEqual({ kind: 'path', pathId: c.animation.motionPaths[0].id, editing: true })
    expect([useDirector.getState().tab, useDirector.getState().selected]).toEqual(['motion', [a]])
    openTab(a, 'attrs')
    expect([useDirector.getState().tab, useTimeline.getState().picked]).toEqual(['attrs', null])
    useDirector.getState().select([b])
    useTimeline.getState().set({ picked: { kind: 'key', trackId: 'k', prop: null, time: 0 } })
    openTab(b, 'motion')
    expect([useDirector.getState().tab, useTimeline.getState().picked?.kind]).toEqual(['motion', 'key'])
  })

  it('writes a preset move to the main camera track with another camera selected', async () => {
    const c = compile(validate({ commands: [{ op: 'add_camera', ref: 'side', shot_size: 'full', side: 'left' }] }), newComposition('Main'), {}).composition
    const side = c.cameras[1].id
    useDirector.getState().open('n1', c)
    useDirector.getState().select([side])
    const host = mount(MotionTab, { props: { targetId: side }, attachTo: document.body })
    ;(host.element.querySelector('.d3t-wide') as HTMLButtonElement).click()
    await host.vm.$nextTick()
    ;([...document.querySelectorAll('.d3t-move-menu .cr-menu-item')].find((b) => b.textContent === t('d3t.move.orbit')) as HTMLButtonElement).click()
    const tracks = useDirector.getState().composition!.animation.cameraTracks
    expect(tracks.map((k) => [k.targetId, k.keyframes.length])).toEqual([[MAIN_CAMERA_ID, 5]])
    host.unmount()
  })

  it('is only offered for a single selection', async () => {
    const c = scene()
    useDirector.getState().open('n1', c)
    useDirector.getState().select([c.props[0].id])
    const host = mount(Properties)
    const tabs = () => [...host.element.parentElement!.querySelectorAll('.d3-tabs button')].map((x) => x.textContent)
    expect(tabs()).toContain(t('d3t.tabMotion'))
    useDirector.getState().select(c.props.map((p) => p.id))
    await host.vm.$nextTick()
    expect(tabs()).not.toContain(t('d3t.tabMotion'))
    host.unmount()
  })
})
