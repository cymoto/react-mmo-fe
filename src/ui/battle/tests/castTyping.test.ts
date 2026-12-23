import { describe, expect, it } from 'vitest'
import { isTypingDone, lettersToType, START_TYPING, typeText, wordLetters } from '../castTyping'

const target = lettersToType(['Ignis', 'nox'])

describe('lettersToType', () => {
  it('runs the words together in small letters', () => {
    expect(target).toBe('ignisnox')
  })
})

describe('typeText', () => {
  it('moves on one letter for each right one, in either case', () => {
    expect(typeText(target, START_TYPING, 'iG')).toEqual({ typed: 2, mistyped: false })
  })

  it('skips spaces and anything else that isn’t a letter', () => {
    expect(typeText(target, { typed: 5, mistyped: false }, ' n-')).toEqual({ typed: 6, mistyped: false })
  })

  it('stops for good on the first wrong letter', () => {
    const wrong = typeText(target, START_TYPING, 'ix')
    expect(wrong).toEqual({ typed: 1, mistyped: true })
    expect(typeText(target, wrong, 'g')).toBe(wrong)
  })

  it('ignores anything typed after the last letter', () => {
    const done = typeText(target, START_TYPING, 'ignisnox')
    expect(isTypingDone(target, done)).toBe(true)
    expect(typeText(target, done, 'q')).toBe(done)
  })
})

describe('wordLetters', () => {
  it('marks each letter typed, next or waiting, word by word', () => {
    const states = wordLetters(['ab', 'cd'], 3).map((word) => word.map((letter) => letter.state))
    expect(states).toEqual([
      ['typed', 'typed'],
      ['typed', 'next'],
    ])
  })
})
