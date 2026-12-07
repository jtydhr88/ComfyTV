import { describe, expect, it } from 'vitest'

import type { Skill } from '@/api/schemas'
import { i18n } from '@/i18n'

import { builtinSkillText } from './skillText'

const skill = (name: string, source: string): Skill => ({
  name, source, description: 'English', display_name: '', valid: true, enabled: true, error: '',
})

describe('builtinSkillText', () => {
  it('translates built-in skills and leaves user skills alone', () => {
    i18n.global.locale.value = 'zh'
    expect(builtinSkillText(skill('brainstorm', 'builtin'), 'title')).toBe('头脑风暴')
    expect(builtinSkillText(skill('brainstorm', 'user'), 'title')).toBeNull()
    expect(builtinSkillText(skill('poster-artist', 'builtin'), 'description')).toBeNull()
    i18n.global.locale.value = 'en'
  })
})
