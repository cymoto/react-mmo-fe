import { describe, expect, it } from 'vitest'
import { isAllowedEmail } from '../allowedEmail'

/** SHA-256 of "owner@example.com": the stand-in for the real allowed email's hash in wrangler.jsonc. */
const OWNER_HASH = 'c8cd3c6427301eaf6665bccacd65ddb614527acc843a15463e3faba57124c351'

describe('isAllowedEmail', () => {
  it('lets in the one allowed email', async () => {
    expect(await isAllowedEmail('owner@example.com', OWNER_HASH)).toBe(true)
  })

  it('ignores letter case and spaces, like Gmail does', async () => {
    expect(await isAllowedEmail('  Owner@Example.COM ', OWNER_HASH)).toBe(true)
  })

  it('keeps out any other email', async () => {
    expect(await isAllowedEmail('stranger@example.com', OWNER_HASH)).toBe(false)
  })

  it('keeps everyone out when the setting is missing', async () => {
    expect(await isAllowedEmail('owner@example.com', undefined)).toBe(false)
    expect(await isAllowedEmail('owner@example.com', '')).toBe(false)
  })

  it('keeps out a missing email', async () => {
    expect(await isAllowedEmail(undefined, OWNER_HASH)).toBe(false)
  })
})
