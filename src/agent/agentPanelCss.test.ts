import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(resolve(__dirname, 'native/agentPanel.css'), 'utf-8')

describe('agentPanel.css', () => {
  it('paints the running tool title with variables that exist at runtime', () => {
    const start = css.indexOf('.agent-shimmer-text {')
    const shimmer = css.slice(start, css.indexOf('}', start))
    expect(shimmer).toContain('var(--muted-foreground')
    expect(shimmer).toContain('var(--base-foreground')
    expect(shimmer).not.toMatch(/var\(--color-/)
  })
})
