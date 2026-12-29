import { describe, expect, it } from 'vitest'
import { readJwtPayload, trustedUser } from '../googleToken'

/** A JWT with these claims (the header and signature aren't read, so they're placeholders). */
function jwtWith(claims: Record<string, unknown>): string {
  const base64url = btoa(JSON.stringify(claims)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  return `header.${base64url}.signature`
}

const NOW = 1_700_000_000_000

/** Claims that check out for the client id "app", unless a test changes one. */
function goodClaims(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return { iss: 'https://accounts.google.com', aud: 'app', exp: NOW / 1000 + 60, email_verified: true, sub: '123', email: 'player@example.com', ...overrides }
}

describe('readJwtPayload', () => {
  it('decodes the claims, padding and all', () => {
    expect(readJwtPayload(jwtWith({ sub: '1' }))).toEqual({ sub: '1' })
    expect(readJwtPayload(jwtWith({ email: 'a?b>c@example.com' }))).toEqual({ email: 'a?b>c@example.com' })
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

  it('refuses claims from someone else, for another app, expired, or with an unverified email', () => {
    expect(trustedUser(goodClaims({ iss: 'https://evil.example' }), 'app', NOW)).toBeNull()
    expect(trustedUser(goodClaims({ aud: 'other-app' }), 'app', NOW)).toBeNull()
    expect(trustedUser(goodClaims({ exp: NOW / 1000 - 1 }), 'app', NOW)).toBeNull()
    expect(trustedUser(goodClaims({ email_verified: false }), 'app', NOW)).toBeNull()
  })

  it('refuses claims missing who signed in', () => {
    expect(trustedUser(goodClaims({ sub: undefined }), 'app', NOW)).toBeNull()
    expect(trustedUser(goodClaims({ email: 42 }), 'app', NOW)).toBeNull()
  })
})
