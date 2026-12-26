import { upperFirst } from 'es-toolkit'
import { ref } from 'vue'

import { i18n } from '../i18n'
import { api } from '../scripts/api'

const titles = ref<Record<string, string>>({})

export async function loadToolTitles(): Promise<void> {
  const response = await api.fetchApi(`/comfytv/bot/tool_titles?locale=${i18n.global.locale.value}`)
  if (response.ok) titles.value = await response.json()
}

function namedTool(bare: string): string | undefined {
  const key = `bot.tools.${bare}`
  return i18n.global.te(key) ? i18n.global.t(key) : titles.value[bare]
}

export const isNamedTool = (name: string) => !!namedTool(name)

export function comfyToolLabel(name: string): string {
  const bare = name.replace(/^mcp__.+?__/, '')
  return namedTool(bare) || upperFirst(bare.replaceAll('_', ' '))
}
