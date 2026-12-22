import { describe, expect, it } from 'vitest'
import { arrowForKey, isAnswerReady } from '../parryKeys'

describe('arrowForKey', () => {
  it('reads the arrow keys and WASD, in either case', () => {
    expect(arrowForKey('ArrowUp')).toBe('up')
    expect(arrowForKey('ArrowLeft')).toBe('left')
    expect(arrowForKey('d')).toBe('right')
    expect(arrowForKey('S')).toBe('down')
  })

  it('ignores other keys', () => {
    expect(arrowForKey('Enter')).toBeUndefined()
    expect(arrowForKey('x')).toBeUndefined()
  })
})

describe('isAnswerReady', () => {
  const arrows = ['up', 'left', 'down'] as const

  it('waits while the presses so far are right', () => {
    expect(isAnswerReady([...arrows], ['up'])).toBe(false)
    expect(isAnswerReady([...arrows], ['up', 'left'])).toBe(false)
  })

  it('answers once every arrow is pressed', () => {
    expect(isAnswerReady([...arrows], ['up', 'left', 'down'])).toBe(true)
  })

  it('answers at once on a wrong press', () => {
    expect(isAnswerReady([...arrows], ['down'])).toBe(true)
    expect(isAnswerReady([...arrows], ['up', 'right'])).toBe(true)
  })
})
