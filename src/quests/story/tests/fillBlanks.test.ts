import { describe, expect, it } from 'vitest'
import { fillBlanks, fillBlanksDeep, blanksIn } from '../fillBlanks'

describe('fillBlanks', () => {
  it('puts each word in its blank', () => {
    expect(fillBlanks('Slip through the {cover} near {place}', { cover: 'reeds', place: 'Ashmoor' })).toBe(
      'Slip through the reeds near Ashmoor',
    )
  })

  it('fills every copy of a blank', () => {
    expect(fillBlanks('{voter} and {voter}', { voter: 'Mira' })).toBe('Mira and Mira')
  })

  it('leaves blanks it has no word for, so they can be filled later', () => {
    expect(fillBlanks('{voters} wave at {spot}', { spot: 'the inn' })).toBe('{voters} wave at the inn')
  })
})

describe('fillBlanksDeep', () => {
  it('fills text inside lists and objects, however deep, and leaves the original alone', () => {
    const steps = ['Into the {cover}.', { if: { chance: 0.5 }, then: ['{cover} rustle.'], else: [{ say: 'Quiet {cover}.' }] }]
    const filled = fillBlanksDeep(steps, { cover: 'ferns' })
    expect(filled).toEqual(['Into the ferns.', { if: { chance: 0.5 }, then: ['ferns rustle.'], else: [{ say: 'Quiet ferns.' }] }])
    expect(steps[0]).toBe('Into the {cover}.')
  })
})

describe('blanksIn', () => {
  it('lists the blank names used in a text', () => {
    expect(blanksIn('{best_FAI} kneels {spot}.')).toEqual(['best_FAI', 'spot'])
  })
})
