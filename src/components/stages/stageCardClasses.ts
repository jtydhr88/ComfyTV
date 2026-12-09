export const sectionLabel = 'ctv:text-2xs ctv:uppercase ctv:tracking-wide ctv:opacity-60 ctv:mb-[3px]'
export const contextToggle = 'ctv:flex ctv:items-center ctv:gap-1.5 ctv:w-full ctv:py-0 ctv:px-0 ctv:bg-transparent ctv:border-0 ctv:cursor-pointer ctv:text-left ctv:[font-family:inherit]'

export const textOutputBtn = 'ctv:flex ctv:items-center ctv:justify-center ctv:size-5 ctv:p-0 ctv:rounded-sm ctv:text-xs ctv:cursor-pointer'
  + ' ctv:bg-secondary-background ctv:border ctv:border-border-subtle ctv:text-muted-foreground ctv:hover:text-base-foreground ctv:hover:border-primary-background'

const COMFY_BTN_BASE = 'ctv:relative ctv:inline-flex ctv:items-center ctv:justify-center ctv:gap-2 ctv:cursor-pointer'
  + ' ctv:touch-manipulation ctv:whitespace-nowrap ctv:appearance-none ctv:border-none ctv:transition-colors'
  + ' ctv:disabled:pointer-events-none ctv:disabled:opacity-50'

const COMFY_SIZE_LG = ' ctv:h-10 ctv:rounded-lg ctv:px-4 ctv:py-2 ctv:text-sm ctv:font-medium'
const COMFY_SIZE_SM = ' ctv:h-6 ctv:rounded-sm ctv:px-2 ctv:py-1 ctv:text-xs ctv:font-medium'

export const tileDisconnectBtn = COMFY_BTN_BASE
  + ' ctv:size-5 ctv:p-0 ctv:rounded-full'
  + ' ctv:bg-transparent ctv:text-destructive-background ctv:hover:bg-destructive-background/10'

export const clearBtn = COMFY_BTN_BASE
  + ' ctv:h-5 ctv:px-1.5 ctv:rounded-sm ctv:text-3xs ctv:font-semibold ctv:tracking-wide'
  + ' ctv:bg-transparent ctv:text-muted-foreground ctv:hover:bg-destructive-background/10 ctv:hover:text-destructive-background'

export const clearConfirmBtn = COMFY_BTN_BASE
  + ' ctv:h-5 ctv:px-1.5 ctv:rounded-sm ctv:text-3xs ctv:font-semibold ctv:tracking-wide'
  + ' ctv:bg-destructive-background ctv:text-base-foreground ctv:hover:bg-destructive-background-hover'

export function runBtnClass(running: boolean) {
  const v = running
    ? ' ctv:bg-destructive-background ctv:text-base-foreground ctv:hover:bg-destructive-background-hover'
    : ' ctv:bg-primary-background ctv:text-base-foreground ctv:hover:bg-primary-background-hover'
  return COMFY_BTN_BASE + COMFY_SIZE_LG + v
}

export function actionBtnClass(open: boolean) {
  const v = open
    ? ' ctv:bg-primary-background ctv:text-base-foreground ctv:hover:bg-primary-background-hover'
    : ' ctv:bg-secondary-background ctv:text-secondary-foreground ctv:hover:bg-secondary-background-hover'
  return COMFY_BTN_BASE + COMFY_SIZE_SM + v
}

export const presetBtnClass = COMFY_BTN_BASE + COMFY_SIZE_SM
  + ' ctv:bg-secondary-background ctv:text-secondary-foreground ctv:hover:bg-secondary-background-hover'
