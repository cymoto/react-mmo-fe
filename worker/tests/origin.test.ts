import { describe, expect, it } from 'vitest'
import { isAllowedOrigin, SITE } from '../origin'

describe('isAllowedOrigin', () => {
  it('lets a GET come from anywhere', () => {
    expect(isAllowedOrigin('GET', null)).toBe(true)
    expect(isAllowedOrigin('GET', 'https://other.example')).toBe(true)
  })

  it("only lets changes come from the game's own page", () => {
    expect(isAllowedOrigin('PUT', SITE)).toBe(true)
    expect(isAllowedOrigin('POST', 'https://other.example')).toBe(false)
    expect(isAllowedOrigin('PUT', null)).toBe(false)
  })
})
