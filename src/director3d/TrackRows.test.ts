import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h, ref } from 'vue'

import { t } from '@/director3d/host/i18n'
import { compile } from '@/director3d/agent/compile'
import { validate } from '@/director3d/agent/validate'
import { newComposition, type CharacterTrack } from '@/director3d/model'
import { useDirector } from '@/director3d/store'
import { useTimeline } from '@/director3d/timelineState'
import { replaceTrack, setKey, trackFor } from '@/director3d/trackEdit'
import TrackRows from '@/director3d/TrackRows.vue'

async function render(onKeydown?: () => void) {
  const base = compile(validate({ commands: [{ op: 'add_character', ref: 'hero', at: { x: 0, z: 0 } }] }), newComposition('Main'), {}).composition
  const id = base.characters[0].id
  let c = base
  for (const time of [0, 2, 2.2]) c = setKey(c, id, ['position'], time, 'Camera', { position: { x: time, y: 0, z: 0 } })
  useDirector.getState().open('n1', c)
  useTimeline.getState().set({ time: 0, curve: null, expanded: [trackFor(c.animation, id)!.track.id] })
  const composition = useDirector((s) => s.composition!)
  const selected = ref<string[]>([])
  const Host = defineComponent(() => () => h('div', { onKeydown }, [h(TrackRows, {
    composition: composition.value, pps: 100, selected: selected.value, commit: useDirector.getState().commit, select: useDirector.getState().select, seek: () => {},
  })]))
  const host = mount(Host, { attachTo: document.body })
  return { host, el: host.element as HTMLElement, id, selected, tick: () => host.vm.$nextTick() }
}

describe('TrackRows', () => {
  it('offers a curve button on each key segment wide enough, which selects the object and opens or closes that segment in the right panel', async () => {
    const { host, el, id, tick } = await render()
    const buttons = el.querySelectorAll('.d3t-seg .d3t-seg-curve')
    expect(buttons).toHaveLength(1)
    ;(buttons[0] as HTMLButtonElement).click()
    await tick()
    const trackId = trackFor(useDirector.getState().composition!.animation, id)!.track.id
    expect(useDirector.getState().selected).toEqual([id])
    expect(useTimeline.getState().curve).toEqual({ trackId, prop: 'position', span: [0, 2] })
    expect(el.querySelector('.d3t-seg.is-open')).not.toBeNull()
    ;(el.querySelector('.d3t-seg-curve') as HTMLButtonElement).click()
    expect(useTimeline.getState().curve).toBeNull()
    host.unmount()
  })

  it('selects the track on a click in its lane and leaves the playhead alone', async () => {
    const { host, el, id } = await render()
    useDirector.getState().select([])
    useTimeline.getState().set({ time: 1 })
    for (const lane of el.querySelector('.d3t-group')!.querySelectorAll('.d3t-lane')) {
      lane.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: 350 }))
      expect(useDirector.getState().selected).toEqual([id])
    }
    expect(useTimeline.getState().time).toBe(1)
    host.unmount()
  })

  it('expands the track of a newly selected object and offers no expander on a track without keys', async () => {
    const { host, el, id, selected, tick } = await render()
    useTimeline.getState().set({ expanded: [] })
    await tick()
    expect(el.querySelectorAll('.d3t-prop')).toHaveLength(0)
    expect(el.querySelectorAll('button.d3t-chev')).toHaveLength(1)
    selected.value = [id]
    await tick()
    expect(useTimeline.getState().expanded).toEqual([trackFor(useDirector.getState().composition!.animation, id)!.track.id])
    host.unmount()
  })

  it('offers only Delete on a property row, as the original, and no menu on a character track', async () => {
    const { host, el, id, tick } = await render()
    el.querySelector('.d3t-track .d3t-label')!.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true }))
    await tick()
    expect(el.querySelector('.d3t-menu')).toBeNull()
    el.querySelector('.d3t-prop .d3t-label')!.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 10, clientY: 10 }))
    await tick()
    const items = [...el.querySelectorAll('.d3t-menu button')]
    expect(items.map((b) => b.textContent)).toEqual([t('d3t.deleteProperty')])
    ;(items[0] as HTMLButtonElement).click()
    const tr = trackFor(useDirector.getState().composition!.animation, id)!.track as CharacterTrack
    expect(tr.transformKeyframes).toEqual([])
    host.unmount()
  })

  it('closes the property menu on Esc without letting the key reach the editor', async () => {
    let reached = false
    const { host, el, tick } = await render(() => { reached = true })
    el.querySelector('.d3t-prop .d3t-label')!.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 10, clientY: 10 }))
    await tick()
    el.querySelector('.d3t-menu-mask')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await tick()
    expect([el.querySelector('.d3t-menu'), reached]).toEqual([null, false])
    host.unmount()
  })

  it('draws each motion clip as a bar across its span on the character row, with nothing to grab', async () => {
    const { host, el, id, tick } = await render()
    const c = useDirector.getState().composition!
    const tr = trackFor(c.animation, id)!.track as CharacterTrack
    useDirector.getState().commit(replaceTrack(c, 'character', { ...tr, motionClips: [{ id: 'w', motion: 'walk', start: 0.5, end: 1.75 }, { id: 'z', motion: 'wave', start: 2, end: 2.002 }] }))
    await tick()
    const spans = [...el.querySelectorAll<HTMLElement>('.d3t-track .d3t-span')]
    expect(spans.map((s) => [s.style.left, s.style.width])).toEqual([['50px', '125px']])
    expect(el.querySelectorAll('.d3t-prop .d3t-span')).toHaveLength(0)
    host.unmount()
  })
})
