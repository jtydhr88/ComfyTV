import { describe, expect, it } from 'vitest'

import fixture from '@/director3d/vcam/qr.fixture.json'
import { qrMatrix, qrPath } from '@/director3d/vcam/qr'

describe('qr code', () => {
  it.each(fixture)('encodes $value', ({ value, size, path }) => {
    const modules = qrMatrix(value)
    expect(modules.length).toBe(size)
    expect(qrPath(modules)).toBe(path)
  })

  it('refuses text that fits no version', () => {
    expect(() => qrMatrix('x'.repeat(3000))).toThrow()
  })
})
