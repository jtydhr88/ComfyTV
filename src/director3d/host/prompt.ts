export const fill = (text: string, values: Record<string, string | number> = {}) =>
  text.replace(/\r\n/g, '\n').replace(/\n$/, '').replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match))
