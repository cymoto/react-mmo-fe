import { describe, expect, it } from 'vitest'
import { isGiftCount, isMoneyTier } from '../gifts'
import { OWNER_EMAIL, testEnv } from './fakeD1'
import { call, signIn } from './requests'

/** A test world where the admin has given the friend two gifts. */
const friendWithTwoGifts = async () => {
  const env = testEnv()
  env.DB.raw.prepare('INSERT INTO allowed_emails (email, added_at) VALUES (?, ?)').run('friend@example.com', 1)
  const admin = await signIn(env, 'g-owner', OWNER_EMAIL)
  const friend = await signIn(env, 'g-friend', 'friend@example.com')
  await call(env, 'POST', '/api/admin/gift', { cookie: admin, body: { googleId: 'g-friend', tier: 'gold', count: '5' } })
  await call(env, 'POST', '/api/admin/gift', { cookie: admin, body: { googleId: 'g-friend', tier: 'diamond', count: '2' } })
  return { env, admin, friend }
}

describe('GET /api/gifts', () => {
  it('lists the signed-in player’s waiting gifts, oldest first', async () => {
    const { env, friend } = await friendWithTwoGifts()
    const { body } = await call(env, 'GET', '/api/gifts', { cookie: friend })
    expect(body.gifts.map((gift: { tier: string }) => gift.tier)).toEqual(['gold', 'diamond'])
  })

  it('shows a player only their own gifts', async () => {
    const { env, admin } = await friendWithTwoGifts()
    expect((await call(env, 'GET', '/api/gifts', { cookie: admin })).body.gifts).toEqual([])
  })

  it('turns away a signed-out browser', async () => {
    expect((await call(testEnv(), 'GET', '/api/gifts')).status).toBe(401)
  })
})

describe('POST /api/gifts/claim', () => {
  it('marks the gifts picked up, so they are not handed out again (and a second claim is harmless)', async () => {
    const { env, friend } = await friendWithTwoGifts()
    const ids = (await call(env, 'GET', '/api/gifts', { cookie: friend })).body.gifts.map((gift: { id: number }) => gift.id)
    expect((await call(env, 'POST', '/api/gifts/claim', { cookie: friend, body: { ids } })).status).toBe(200)
    expect((await call(env, 'POST', '/api/gifts/claim', { cookie: friend, body: { ids } })).status).toBe(200)
    expect((await call(env, 'GET', '/api/gifts', { cookie: friend })).body.gifts).toEqual([])
  })

  it('can’t claim another player’s gifts', async () => {
    const { env, admin, friend } = await friendWithTwoGifts()
    const ids = (await call(env, 'GET', '/api/gifts', { cookie: friend })).body.gifts.map((gift: { id: number }) => gift.id)
    await call(env, 'POST', '/api/gifts/claim', { cookie: admin, body: { ids } })
    expect((await call(env, 'GET', '/api/gifts', { cookie: friend })).body.gifts).toHaveLength(2)
  })

  it('turns down a body that isn’t a short list of whole-number ids', async () => {
    const { env, friend } = await friendWithTwoGifts()
    for (const body of [{}, { ids: 'all' }, { ids: [1.5] }, { ids: Array.from({ length: 101 }, (_, i) => i) }]) {
      expect((await call(env, 'POST', '/api/gifts/claim', { cookie: friend, body })).status).toBe(400)
    }
  })
})

describe('isMoneyTier', () => {
  it('knows every money tier, copper to red diamond, and nothing else', () => {
    expect(isMoneyTier('copper')).toBe(true)
    expect(isMoneyTier('redDiamond')).toBe(true)
    expect(isMoneyTier('mithril')).toBe(false)
    expect(isMoneyTier('toString')).toBe(false)
  })
})

describe('isGiftCount', () => {
  it('takes a whole number above 0, written as text, up to 30 digits', () => {
    expect(isGiftCount('5')).toBe(true)
    expect(isGiftCount('9'.repeat(30))).toBe(true)
    expect(isGiftCount('9'.repeat(31))).toBe(false)
    expect(isGiftCount('0')).toBe(false)
    expect(isGiftCount('05')).toBe(false)
    expect(isGiftCount(5)).toBe(false)
  })
})
