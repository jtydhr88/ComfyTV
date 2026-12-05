import { describe, expect, it } from 'vitest'

import { newComposition } from '@/director3d/model'
import { seatPlace, seatUnder, SEATS } from '@/director3d/seating'
import { applyTemplate, hasContent, TEMPLATES } from '@/director3d/templates'

describe('scene templates', () => {
  it.each(TEMPLATES)('%s seats every sitting person on a seat', (id) => {
    const c = applyTemplate(newComposition('Cam 1'), id, 'Cam 1')
    for (const ch of c.characters.filter((x) => x.pose === 'sit')) expect(seatUnder(ch, c.props)).toBeGreaterThan(0)
  })

  it('asks before replacing a scene that has something in it', () => {
    expect(hasContent(newComposition('Cam 1'))).toBe(false)
    expect(hasContent(applyTemplate(newComposition('Cam 1'), 'monologue', 'Cam 1'))).toBe(true)
  })
})

describe('sofa seating', () => {
  it('sits forward on a sofa so the shins clear its base, and in the middle of a chair', () => {
    const prop = (assetId: 'sofa' | 'chair') => ({ id: 'p', label: '', assetId, position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 }, uniformScale: 1, color: '', visible: true, locked: false })
    expect(seatPlace(prop('sofa')).position.z).toBeCloseTo(SEATS.sofa!.front)
    expect(seatPlace(prop('chair')).position.z).toBe(0)
  })
})
