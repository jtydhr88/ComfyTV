import type { Skill } from '@/api/schemas'
import { i18n } from '@/i18n'

export function builtinSkillText(skill: Skill, field: 'title' | 'description'): string | null {
  const key = `skills.builtin.${skill.name}.${field}`
  return skill.source === 'builtin' && i18n.global.te(key) ? i18n.global.t(key) : null
}
