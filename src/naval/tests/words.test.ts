import { describe, expect, it } from 'vitest'
import { countOf } from '../words'

describe('naval words', () => {
  it('says rifleman for one and riflemen for any other number', () => {
    expect(countOf(1, 'rifleman', 'riflemen')).toBe('1 rifleman')
    expect(countOf(0, 'rifleman', 'riflemen')).toBe('0 riflemen')
    expect(countOf(3, 'cannon', 'cannons')).toBe('3 cannons')
  })
})
