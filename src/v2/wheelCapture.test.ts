import { afterEach, describe, expect, it } from 'vitest'
import { ref } from 'vue'
import { bindWheelCapture, isTextEntry, useHoverFocus } from '@/v2/wheelCapture'

function setup() {
  const outside = document.createElement('button')
  const roll = document.createElement('div')
  roll.tabIndex = -1
  document.body.append(outside, roll)
  return { outside, roll, hover: useHoverFocus(ref(roll)) }
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('useHoverFocus', () => {
  it('gives back focus taken on hover when the pointer leaves', () => {
    const { roll, hover } = setup()
    hover.focusRoll()
    expect(document.activeElement).toBe(roll)
    hover.releaseRoll()
    expect(document.activeElement).toBe(document.body)
  })

  it('hands focus back to the element that had it before the hover', () => {
    const { outside, roll, hover } = setup()
    outside.focus()
    hover.focusRoll()
    expect(document.activeElement).toBe(roll)
    hover.releaseRoll()
    expect(document.activeElement).toBe(outside)
  })

  it('keeps focus the user clicked into', () => {
    const { roll, hover } = setup()
    hover.focusRoll()
    hover.claimRoll()
    hover.releaseRoll()
    expect(document.activeElement).toBe(roll)
  })

  it('leaves focus alone when the roll did not take it', () => {
    const { outside, hover } = setup()
    outside.focus()
    hover.releaseRoll()
    expect(document.activeElement).toBe(outside)
  })

  it('does not take focus from a select', () => {
    const { roll, hover } = setup()
    const select = document.createElement('select')
    document.body.append(select)
    select.focus()
    hover.focusRoll()
    expect(document.activeElement).toBe(select)
    expect(isTextEntry(select)).toBe(true)
    expect(roll.contains(document.activeElement)).toBe(false)
  })
})

describe('bindWheelCapture', () => {
  it('leaves focus inside a hover-focus roll to the roll', () => {
    const card = document.createElement('div')
    const roll = document.createElement('div')
    roll.setAttribute('data-hover-focus', '')
    const scroller = document.createElement('div')
    scroller.style.overflowY = 'auto'
    Object.defineProperty(scroller, 'scrollHeight', { value: 500 })
    Object.defineProperty(scroller, 'clientHeight', { value: 100 })
    roll.append(scroller)
    card.append(roll)
    document.body.append(card)
    bindWheelCapture(card)
    scroller.dispatchEvent(new PointerEvent('pointerover', { bubbles: true }))
    expect(document.activeElement).toBe(document.body)
    roll.removeAttribute('data-hover-focus')
    scroller.dispatchEvent(new PointerEvent('pointerover', { bubbles: true }))
    expect(document.activeElement).toBe(scroller)
  })
})
