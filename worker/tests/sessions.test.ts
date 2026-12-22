import { describe, expect, it } from 'vitest'
import { sessionCookie } from '../sessions'

describe('sessionCookie', () => {
  it('is sent back to every /api address, and a Max-Age of 0 clears it', () => {
    expect(sessionCookie('abc', 60)).toBe('idle_session=abc; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=60')
    expect(sessionCookie('', 0)).toBe('idle_session=; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=0')
  })
})
