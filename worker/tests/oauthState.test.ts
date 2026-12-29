import { describe, expect, it } from 'vitest'
import { stateCookie } from '../oauthState'

describe('stateCookie', () => {
  it('is only sent back to the Google sign-in addresses', () => {
    expect(stateCookie('s', 600)).toBe('idle_oauth_state=s; Path=/api/google; HttpOnly; Secure; SameSite=Lax; Max-Age=600')
  })
})
