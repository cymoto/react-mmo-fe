import { describe, expect, it } from 'vitest'
import { cleanEmail, isAdminEmail, looksLikeEmail, maySignIn } from '../allowedEmail'
import { OWNER_HASH, testEnv } from './fakeD1'

describe('isAdminEmail', () => {
  // True only for the admin email (ignoring letter case and spaces, like Gmail does), and false
  // for everyone when the setting is missing.
  it.each<[string | undefined, string | undefined, boolean]>([
    ['owner@example.com', OWNER_HASH, true],
    ['  Owner@Example.COM ', OWNER_HASH, true],
    ['stranger@example.com', OWNER_HASH, false],
    ['owner@example.com', undefined, false],
    ['owner@example.com', '', false],
    [undefined, OWNER_HASH, false],
  ])('is %s with the setting %s: %s', async (email, setting, isAdmin) => {
    expect(await isAdminEmail(email, setting)).toBe(isAdmin)
  })
})

describe('maySignIn', () => {
  it('lets in the admin, and an email on the allow list in any letter case', async () => {
    const env = testEnv()
    expect(await maySignIn(env, 'owner@example.com')).toBe(true)
    env.DB.raw.prepare('INSERT INTO allowed_emails (email, added_at) VALUES (?, ?)').run('friend@example.com', 1)
    expect(await maySignIn(env, ' Friend@Example.com')).toBe(true)
  })

  it('keeps out an email that is neither, or a missing email', async () => {
    expect(await maySignIn(testEnv(), 'stranger@example.com')).toBe(false)
    expect(await maySignIn(testEnv(), undefined)).toBe(false)
  })
})

describe('cleanEmail', () => {
  it('is the email in lower case with the spaces around it taken off', () => {
    expect(cleanEmail('  Friend@Example.COM ')).toBe('friend@example.com')
  })
})

describe('looksLikeEmail', () => {
  // It takes something@something.something, and turns down text with no @, a space, no dot
  // after the @, or more than 254 characters.
  it.each([
    ['friend@example.com', true],
    ['friend.example.com', false],
    ['a friend@example.com', false],
    ['friend@example', false],
    [`${'a'.repeat(250)}@example.com`, false],
  ])('says %s looks like an email: %s', (text, looks) => {
    expect(looksLikeEmail(text)).toBe(looks)
  })
})
