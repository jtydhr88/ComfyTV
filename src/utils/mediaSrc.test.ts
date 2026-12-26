import { describe, expect, it } from 'vitest'

import { mediaSrc } from './mediaSrc'

describe('mediaSrc', () => {
  it('asks ComfyUI for a saved file under /api and leaves every other address', () => {
    expect(mediaSrc('/view?filename=a.png&type=output')).toBe('/api/view?filename=a.png&type=output')
    for (const url of ['/api/view?filename=a.png', '/api/comfytv/thumb?url=x', 'blob:1', 'data:image/png;base64,a', 'http://other:8188/view?filename=a.png', ''])
      expect(mediaSrc(url)).toBe(url)
    expect(mediaSrc(null)).toBeNull()
    expect(mediaSrc(undefined)).toBeUndefined()
  })
})
