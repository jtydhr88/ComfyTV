import { describe, it, expect, vi } from 'vitest'
import { defineComponent, ref } from 'vue'
import { mount } from '@vue/test-utils'
import { useMediaTrim } from './useMediaTrim'

describe('useMediaTrim', () => {
  it('reloads the media once after a load error', () => {
    vi.useFakeTimers()
    const video = document.createElement('video')
    const load = vi.fn()
    video.load = load
    let api!: ReturnType<typeof useMediaTrim>
    const wrapper = mount(defineComponent({
      setup() {
        api = useMediaTrim({
          mediaEl: ref(video),
          trackEl: ref(null),
          sourceUrl: ref('/view?filename=a.mp4'),
          modelValue: ref({ start: 0, end: 0 }),
        })
        return () => null
      },
    }))
    video.dispatchEvent(new Event('error'))
    vi.advanceTimersByTime(1000)
    expect(load).toHaveBeenCalledTimes(1)
    video.dispatchEvent(new Event('error'))
    vi.advanceTimersByTime(1000)
    expect(load).toHaveBeenCalledTimes(1)
    expect(api.loadError.value).toBe(true)
    wrapper.unmount()
    vi.useRealTimers()
  })
})
