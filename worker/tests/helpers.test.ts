import { describe, expect, it } from 'vitest'
import { json, randomToken, readCookie, redirect, sha256, toHex, workerCookie } from '../helpers'
import { stateCookie } from '../oauthState'
import { sessionCookie } from '../sessions'

/** A request carrying this Cookie header. */
const withCookies = (cookie: string) => new Request('https://idle.cycat.dev/api/me', { headers: { Cookie: cookie } })

describe('readCookie', () => {
  it('finds one cookie among several, keeping an "=" inside the value', () => {
    expect(readCookie(withCookies('a=1; idle_session=abc; b=2'), 'idle_session')).toBe('abc')
    expect(readCookie(withCookies('token=ab=cd'), 'token')).toBe('ab=cd')
  })

  it('is null when the cookie, or the whole header, is missing', () => {
    expect(readCookie(withCookies('a=1'), 'idle_session')).toBeNull()
    expect(readCookie(new Request('https://idle.cycat.dev/'), 'idle_session')).toBeNull()
  })
})

describe('tokens and hashes', () => {
  it('writes bytes as two hex digits each', () => {
    expect(toHex(new Uint8Array([1, 171, 255]))).toBe('01abff')
  })

  it('makes 64-character random tokens that differ', () => {
    const token = randomToken()
    expect(token).toMatch(/^[0-9a-f]{64}$/)
    expect(randomToken()).not.toBe(token)
  })

  it('hashes with SHA-256', async () => {
    expect(await sha256('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
  })
})

describe('answers', () => {
  it('sends JSON that is never cached', async () => {
    const response = json({ ok: true }, 201)
    expect(response.status).toBe(201)
    expect(response.headers.get('Cache-Control')).toBe('no-store')
    expect(await response.json()).toEqual({ ok: true })
  })

  it('redirects, setting each cookie', () => {
    const response = redirect('/?signin=done', ['a=1', 'b=2'])
    expect(response.status).toBe(302)
    expect(response.headers.get('Location')).toBe('/?signin=done')
    expect(response.headers.getSetCookie()).toEqual(['a=1', 'b=2'])
  })
})

// The Worker-only cookies: the session cookie (sessions.ts) and the sign-in state cookie (oauthState.ts).
describe('cookies', () => {
  it('builds a Worker-only cookie', () => {
    expect(workerCookie('idle_session', 'abc', '/api', 60)).toBe('idle_session=abc; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=60')
  })

  it('sends the session cookie back to every /api address, and a Max-Age of 0 clears it', () => {
    expect(sessionCookie('abc', 60)).toBe('idle_session=abc; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=60')
    expect(sessionCookie('', 0)).toBe('idle_session=; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=0')
  })

  it('sends the sign-in state cookie back only to the Google sign-in addresses', () => {
    expect(stateCookie('s', 600)).toBe('idle_oauth_state=s; Path=/api/google; HttpOnly; Secure; SameSite=Lax; Max-Age=600')
  })
})
