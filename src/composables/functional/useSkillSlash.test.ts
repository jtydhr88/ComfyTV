import { beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'

const listSkills = vi.fn()
vi.mock('@/api', () => ({
  listSkills: (...a: any[]) => listSkills(...a),
}))

import { useSkillSlash } from './useSkillSlash'

function skill(name: string, extra: Record<string, unknown> = {}) {
  return {
    name,
    description: `${name} does things`,
    display_name: '',
    source: 'builtin',
    valid: true,
    enabled: true,
    error: '',
    ...extra,
  }
}

function flush(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0))
}

function key(k: string): KeyboardEvent {
  return new KeyboardEvent('keydown', { key: k, cancelable: true })
}

beforeEach(() => {
  vi.clearAllMocks()
  listSkills.mockResolvedValue({ enabled: true, skills: [
    skill('trailer-cutter'),
    skill('poster-artist', { display_name: 'Poster Artist' }),
    skill('secret', { enabled: false }),
  ] })
})

describe('useSkillSlash', () => {
  it('opens on a leading slash and lazy-loads the list once', async () => {
    const draft = ref('')
    const s = useSkillSlash(() => draft.value, vi.fn())
    expect(s.open.value).toBe(false)
    expect(listSkills).not.toHaveBeenCalled()
    draft.value = '/'
    await nextTick()
    await flush()
    expect(s.open.value).toBe(true)
    expect(listSkills).toHaveBeenCalledTimes(1)
    draft.value = ''
    await nextTick()
    draft.value = '/x'
    await nextTick()
    await flush()
    expect(listSkills).toHaveBeenCalledTimes(1)
  })

  it('filters by name and display name, hiding disabled skills', async () => {
    const draft = ref('/')
    const s = useSkillSlash(() => draft.value, vi.fn())
    await flush()
    expect(s.matches.value.map(m => m.name)).toEqual(['trailer-cutter', 'poster-artist'])
    draft.value = '/poster'
    expect(s.matches.value.map(m => m.name)).toEqual(['poster-artist'])
    draft.value = '/Artist'
    expect(s.matches.value.map(m => m.name)).toEqual(['poster-artist'])
    draft.value = '/secret'
    expect(s.matches.value).toEqual([])
  })

  it('stays closed mid-message, after a space and when skills are turned off', async () => {
    const draft = ref('hello /trailer')
    const s = useSkillSlash(() => draft.value, vi.fn())
    expect(s.open.value).toBe(false)
    draft.value = '/trailer-cutter make a trailer'
    expect(s.open.value).toBe(false)
    listSkills.mockResolvedValueOnce({ enabled: false, skills: [skill('trailer-cutter')] })
    const off = useSkillSlash(() => '/', vi.fn())
    await flush()
    expect(off.matches.value).toEqual([])
  })

  it('arrow keys move the highlight and Enter picks it', async () => {
    const onPick = vi.fn()
    const s = useSkillSlash(() => '/', onPick)
    await flush()
    expect(s.onKeydown(key('ArrowDown'))).toBe(true)
    expect(s.active.value).toBe(1)
    const enter = key('Enter')
    expect(s.onKeydown(enter)).toBe(true)
    expect(enter.defaultPrevented).toBe(true)
    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ name: 'poster-artist' }))
  })

  it('Escape closes the menu for the current text and other keys pass through', async () => {
    const draft = ref('/')
    const s = useSkillSlash(() => draft.value, vi.fn())
    await flush()
    expect(s.onKeydown(key('a'))).toBe(false)
    expect(s.onKeydown(key('Escape'))).toBe(true)
    expect(s.open.value).toBe(false)
    expect(s.onKeydown(key('Enter'))).toBe(false)
    draft.value = '/p'
    expect(s.open.value).toBe(true)
  })

  it('retries loading after a failed fetch', async () => {
    listSkills.mockRejectedValueOnce(new Error('offline'))
    const draft = ref('/')
    const s = useSkillSlash(() => draft.value, vi.fn())
    await flush()
    expect(s.matches.value).toEqual([])
    draft.value = ''
    await nextTick()
    draft.value = '/'
    await nextTick()
    await flush()
    expect(listSkills).toHaveBeenCalledTimes(2)
    expect(s.matches.value.length).toBe(2)
  })
})
