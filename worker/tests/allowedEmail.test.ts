import { describe, expect, it } from 'vitest'
import { cleanEmail, isAdminEmail, looksLikeEmail, maySignIn } from '../allowedEmail'
import { OWNER_HASH, testEnv } from './fakeD1'

describe('isAdminEmail', () => {
  it('is true for the admin email', async () => {
    expect(await isAdminEmail('owner@example.com', OWNER_HASH)).toBe(true)
  })

  it('ignores letter case and spaces, like Gmail does', async () => {
    expect(await isAdminEmail('  Owner@Example.COM ', OWNER_HASH)).toBe(true)
  })

  it('is false for any other email', async () => {
    expect(await isAdminEmail('stranger@example.com', OWNER_HASH)).toBe(false)
  })

  it('is false for everyone when the setting is missing', async () => {
    expect(await isAdminEmail('owner@example.com', undefined)).toBe(false)
    expect(await isAdminEmail('owner@example.com', '')).toBe(false)
  })

  it('is false for a missing email', async () => {
    expect(await isAdminEmail(undefined, OWNER_HASH)).toBe(false)
  })
})

describe('maySignIn', () => {
  it('lets in the admin', async () => {
    expect(await maySignIn(testEnv(), 'owner@example.com')).toBe(true)
  })

  it('lets in an email on the allow list, in any letter case', async () => {
    const env = testEnv()
    env.DB.raw.prepare('INSERT INTO allowed_emails (email, added_at) VALUES (?, ?)').run('friend@example.com', 1)
    expect(await maySignIn(env, ' Friend@Example.com')).toBe(true)
  })

  it('keeps out an email that is neither', async () => {
    expect(await maySignIn(testEnv(), 'stranger@example.com')).toBe(false)
  })

  it('keeps out a missing email', async () => {
    expect(await maySignIn(testEnv(), undefined)).toBe(false)
  })
})

describe('cleanEmail', () => {
  it('is the email in lower case with the spaces around it taken off', () => {
    expect(cleanEmail('  Friend@Example.COM ')).toBe('friend@example.com')
  })
})

describe('looksLikeEmail', () => {
  it('takes something@something.something', () => {
    expect(looksLikeEmail('friend@example.com')).toBe(true)
  })

  it('turns down text with no @, a space, or no dot after the @', () => {
    expect(looksLikeEmail('friend.example.com')).toBe(false)
    expect(looksLikeEmail('a friend@example.com')).toBe(false)
    expect(looksLikeEmail('friend@example')).toBe(false)
  })

  it('turns down an email longer than 254 characters', () => {
    expect(looksLikeEmail(`${'a'.repeat(250)}@example.com`)).toBe(false)
  })
})
