import { describe, expect, it } from 'vitest'
import { googleSignInAddress } from '../google'
import { readJwtPayload, trustedUser } from '../googleToken'

/** A JWT with these claims (the header and signature aren't read, so they're placeholders). */
const jwtWith = (claims: Record<string, unknown>): string => {
  const base64url = btoa(JSON.stringify(claims)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  return `header.${base64url}.signature`
}

const NOW = 1_700_000_000_000

/** Claims that check out for the client id "app", unless a test changes one. */
const goodClaims = (overrides: Record<string, unknown> = {}): Record<string, unknown> => {
  return { iss: 'https://accounts.google.com', aud: 'app', exp: NOW / 1000 + 60, email_verified: true, sub: '123', email: 'player@example.com', ...overrides }
}

// Signing in with Google: the address that sends the player to Google (google.ts), and reading
// the token Google sends back (googleToken.ts).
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

describe('readJwtPayload', () => {
  it('decodes the claims, padding and all', () => {
    expect(readJwtPayload(jwtWith({ sub: '1' }))).toEqual({ sub: '1' })
    expect(readJwtPayload(jwtWith({ email: 'a?b>c@example.com' }))).toEqual({ email: 'a?b>c@example.com' })
  })

  it('is null for a token with no dots, an empty middle part, or claims that are not JSON', () => {
    expect(readJwtPayload('')).toBeNull()
    expect(readJwtPayload('nodots')).toBeNull()
    expect(readJwtPayload('header..signature')).toBeNull()
    expect(readJwtPayload(`header.${btoa('not json')}.signature`)).toBeNull()
  })

  it('is null for something that is not a JWT', () => {
    expect(readJwtPayload('nonsense')).toBeNull()
    expect(readJwtPayload('a.!!!.c')).toBeNull()
  })
})

describe('trustedUser', () => {
  it('accepts fresh claims from Google for this app with a verified email', () => {
    expect(trustedUser(goodClaims(), 'app', NOW)).toEqual({ sub: '123', email: 'player@example.com' })
    expect(trustedUser(goodClaims({ iss: 'accounts.google.com' }), 'app', NOW)).not.toBeNull()
  })

  // Claims from someone else, for another app, expired, with an unverified email, or missing who signed in.
  it.each([
    ['from someone else', { iss: 'https://evil.example' }],
    ['for another app', { aud: 'other-app' }],
    ['expired', { exp: NOW / 1000 - 1 }],
    // The edges of "expired": the very second it runs out, a time that isn't a number, or none at all.
    ['expiring this very moment', { exp: NOW / 1000 }],
    ['with an expiry that is not a number (NaN)', { exp: Number.NaN }],
    ['with an expiry written as text', { exp: String(NOW / 1000 + 60) }],
    ['with no expiry', { exp: undefined }],
    ['with an unverified email', { email_verified: false }],
    ['with no account id', { sub: undefined }],
    ['with an email that is not text', { email: 42 }],
  ])('refuses claims %s', (_why, change) => {
    expect(trustedUser(goodClaims(change), 'app', NOW)).toBeNull()
  })
})
