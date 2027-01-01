import { describe, expect, it } from 'vitest'
import { allowedList, closestWord, didYouMean, editDistance, hintFor } from '../wordHints'

describe('content mistake hints', () => {
  it.each([
    ['nmae', 'name', 1],
    ['speker', 'speaker', 1],
    ['heal', 'heal', 0],
    ['abc', 'xyz', 3],
  ])('counts "%s" as %i letters off "%s"', (a, b, distance) => {
    expect(editDistance(a, b)).toBe(distance)
  })

  it('guesses the known word a typo was meant to be, in any case, and nothing when none is close', () => {
    expect(closestWord('forbid', ['needs', 'forbids', 'tags'])).toBe('forbids')
    expect(closestWord('HEAL', ['heal', 'hurt'])).toBe('heal')
    expect(closestWord('dragon', ['heal', 'hurt'])).toBeUndefined()
  })

  it('says the guess and every allowed word, for the end of a message', () => {
    expect(didYouMean('hael', ['heal', 'hurt'])).toBe(' (did you mean "heal"?)')
    expect(didYouMean('dance', ['heal', 'hurt'])).toBe('')
    expect(allowedList(['heal', 'hurt'])).toBe('; allowed: heal, hurt')
    expect(hintFor('hael', ['heal', 'hurt'])).toBe(' (did you mean "heal"?); allowed: heal, hurt')
  })
})
