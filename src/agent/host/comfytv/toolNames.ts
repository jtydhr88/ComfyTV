import { upperFirst } from 'es-toolkit'

import { i18n } from '../i18n'

export function comfyToolLabel(name: string): string {
  const bare = name.replace(/^mcp__.+?__/, '')
  const key = `bot.tools.${bare}`
  return i18n.global.te(key) ? i18n.global.t(key) : upperFirst(bare.replaceAll('_', ' '))
}
