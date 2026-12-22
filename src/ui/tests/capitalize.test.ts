import { describe, expect, it } from 'vitest'
import { capitalize, lowerFirst } from '../capitalize'

describe('capitalize', () => {
  it('raises only the first letter', () => {
    expect(capitalize('the stolen bell of Ashmoor')).toBe('The stolen bell of Ashmoor')
  })

  it('leaves empty text alone', () => {
    expect(capitalize('')).toBe('')
  })
})

describe('lowerFirst', () => {
  it('lowers only the first letter', () => {
    expect(lowerFirst('Hits one enemy up to 3 away')).toBe('hits one enemy up to 3 away')
  })
})
