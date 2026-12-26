export function splitJsonInput(input: string): { name: string; path: string[] } {
  const at = input.indexOf('#/')
  if (at < 0) return { name: input, path: [] }
  return {
    name: input.slice(0, at),
    path: input.slice(at + 2).split('/').map(k => k.replaceAll('~1', '/').replaceAll('~0', '~')),
  }
}

export function jsonInputWith(text: string, path: string[], value: unknown): string {
  const data = text.trim() ? JSON.parse(text) : {}
  let at = data
  for (const key of path.slice(0, -1)) at = at[key] ??= {}
  at[path[path.length - 1]] = value
  return JSON.stringify(data)
}
