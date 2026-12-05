import type { Composition } from '@/director3d/model'

export const groupOf = (c: Composition, id: string) => c.characterGroups.find((g) => g.members.some((m) => m.id === id))

export function expandGroups(c: Composition, ids: string[]): string[] {
  return [...new Set(ids.flatMap((id) => c.characterGroups.find((g) => g.id === id)?.members.map((m) => m.id) ?? [id]))]
}

export const pickable = (c: Composition, id: string, cameraView: boolean) =>
  !(cameraView && c.cameras.some((e) => e.id === id)) && ![...c.characters, ...c.props, ...c.cameras, ...c.emptyObjects].some((e) => e.id === id && e.locked)

export function pickSelection(c: Composition, selected: string[], id: string | null, additive: boolean): string[] {
  if (!additive) return id ? [groupOf(c, id)?.id ?? id] : []
  if (!id) return selected
  const members = expandGroups(c, selected)
  return members.includes(id) ? members.filter((x) => x !== id) : [...members, id]
}
