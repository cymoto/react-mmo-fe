import { describe, expect, it } from 'vitest'
import { googleSignInAddress } from '../google'

describe('googleSignInAddress', () => {
  it("goes to Google's sign-in page, asking only for the email, and carries the state", () => {
    const address = new URL(googleSignInAddress('app', 'state-1'))
    expect(address.origin + address.pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth')
    expect(address.searchParams.get('client_id')).toBe('app')
    expect(address.searchParams.get('scope')).toBe('openid email')
    expect(address.searchParams.get('state')).toBe('state-1')
    expect(address.searchParams.get('redirect_uri')).toBe('https://idle.cycat.dev/api/google/callback')
  })
})
