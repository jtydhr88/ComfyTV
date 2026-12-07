import { computed, ref, watch } from 'vue'

import { listSkills } from '@/api'
import type { Skill } from '@/api/schemas'

export function useSkillSlash(draft: () => string, onPick: (skill: Skill) => void) {
  const skills = ref<Skill[]>([])
  const loaded = ref(false)
  const active = ref(0)
  const dismissed = ref<string | null>(null)

  const query = computed(() => /^\/(\S*)$/.exec(draft())?.[1]?.toLowerCase() ?? null)
  const open = computed(() => query.value !== null && dismissed.value !== draft())

  const matches = computed(() => {
    const q = query.value
    if (!open.value || q === null) return []
    return skills.value.filter((s) => s.enabled && (
      s.name.toLowerCase().includes(q) || (s.display_name || '').toLowerCase().includes(q)))
  })

  async function ensureLoaded(): Promise<void> {
    if (loaded.value) return
    loaded.value = true
    try {
      const data = await listSkills()
      skills.value = data.enabled ? data.skills : []
    } catch {
      loaded.value = false
    }
  }

  watch(open, (isOpen) => {
    if (isOpen) void ensureLoaded()
  }, { immediate: true })
  watch(query, () => { active.value = 0 })

  function onKeydown(event: KeyboardEvent): boolean {
    const count = matches.value.length
    if (count === 0 || event.isComposing) return false
    if (event.key === 'ArrowDown') active.value = (active.value + 1) % count
    else if (event.key === 'ArrowUp') active.value = (active.value + count - 1) % count
    else if (event.key === 'Tab' || (event.key === 'Enter' && !event.shiftKey)) onPick(matches.value[active.value]!)
    else if (event.key === 'Escape') dismissed.value = draft()
    else return false
    event.preventDefault()
    event.stopPropagation()
    return true
  }

  return { open, matches, active, onKeydown }
}
