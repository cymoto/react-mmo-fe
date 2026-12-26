import { describe, expect, it } from 'vitest'
import { seedFromSearch } from '../smokeSeed'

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
