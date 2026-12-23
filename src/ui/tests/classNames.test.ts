import { describe, expect, it } from 'vitest'
import { classNames } from '../classNames'

describe('classNames', () => {
  it('keeps the base class alone when nothing else is on', () => {
    expect(classNames('small-button', false)).toBe('small-button')
    expect(classNames('tab', null, undefined, '')).toBe('tab')
  })

  it('adds each class that is switched on, in order, with one space between', () => {
    expect(classNames('small-button', true && 'small-button-picked')).toBe('small-button small-button-picked')
    expect(classNames('map-convoy', 'map-convoy-frozen', false)).toBe('map-convoy map-convoy-frozen')
  })
})
