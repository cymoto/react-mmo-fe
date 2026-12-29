/** The small shared helpers the screens use: classNames, the smoke-test seed and toggleOpen. */
import { describe, expect, it } from 'vitest'
import { classNames } from '../classNames'
import { seedFromSearch } from '../smokeSeed'
import { toggleOpen } from '../toggleOpen'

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

describe('seedFromSearch', () => {
  it('reads a whole number seed from ?seed=', () => {
    expect(seedFromSearch('?seed=42')).toBe(42)
    expect(seedFromSearch('?tab=info&seed=7')).toBe(7)
  })

  it('gives null when there is no seed or it is not a whole number from 0 up', () => {
    expect(seedFromSearch('')).toBeNull()
    expect(seedFromSearch('?seed=')).toBeNull()
    expect(seedFromSearch('?seed=abc')).toBeNull()
    expect(seedFromSearch('?seed=1.5')).toBeNull()
    expect(seedFromSearch('?seed=-3')).toBeNull()
  })
})

describe('toggleOpen', () => {
  it('opens what was clicked when nothing is open', () => {
    expect(toggleOpen(null, 'v1')).toBe('v1')
  })

  it('switches to what was clicked when something else is open', () => {
    expect(toggleOpen('v1', 'v2')).toBe('v2')
  })

  it('closes what is open when it is clicked again', () => {
    expect(toggleOpen('v1', 'v1')).toBeNull()
  })
})
