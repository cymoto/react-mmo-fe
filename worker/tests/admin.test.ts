import { describe, expect, it } from 'vitest'
import { OWNER_EMAIL, testEnv } from './fakeD1'
import { call, signIn } from './requests'

/** A test world with the admin and one other player (let in by the allow list) signed in. */
const adminAndFriend = async () => {
  const env = testEnv()
  env.DB.raw.prepare('INSERT INTO allowed_emails (email, added_at) VALUES (?, ?)').run('friend@example.com', 1)
  const admin = await signIn(env, 'g-owner', OWNER_EMAIL)
  const friend = await signIn(env, 'g-friend', 'friend@example.com')
  return { env, admin, friend }
}

describe('the admin check on /api/admin', () => {
  it('turns away a signed-out browser', async () => {
    const env = testEnv()
    expect((await call(env, 'GET', '/api/admin/accounts')).status).toBe(401)
  })

  it('turns away a player who is not the admin', async () => {
    const { env, friend } = await adminAndFriend()
    for (const [method, path] of [
      ['GET', '/api/admin/accounts'],
      ['GET', '/api/admin/allowed'],
      ['POST', '/api/admin/allowed'],
      ['DELETE', '/api/admin/allowed'],
      ['POST', '/api/admin/gift'],
      ['POST', '/api/admin/accounts/remove'],
    ]) {
      expect((await call(env, method, path, { cookie: friend, body: {} })).status).toBe(403)
    }
  })
})

describe('GET /api/me', () => {
  it('says whether the signed-in player is the admin', async () => {
    const { env, admin, friend } = await adminAndFriend()
    expect((await call(env, 'GET', '/api/me', { cookie: admin })).body).toMatchObject({ email: OWNER_EMAIL, isAdmin: true })
    expect((await call(env, 'GET', '/api/me', { cookie: friend })).body).toMatchObject({ email: 'friend@example.com', isAdmin: false })
    expect((await call(env, 'GET', '/api/me')).body).toMatchObject({ email: null, isAdmin: false })
  })
})

describe('GET /api/admin/accounts', () => {
  it('lists every account with its email, join date and last save (null with no save yet)', async () => {
    const { env, admin, friend } = await adminAndFriend()
    await call(env, 'PUT', '/api/save', { cookie: friend, body: { a: 1 } })
    const { status, body } = await call(env, 'GET', '/api/admin/accounts', { cookie: admin })
    expect(status).toBe(200)
    expect(body.accounts).toHaveLength(2)
    const [owner, other] = body.accounts
    expect(owner).toMatchObject({ googleId: 'g-owner', email: OWNER_EMAIL, lastSavedAt: null })
    expect(other).toMatchObject({ googleId: 'g-friend', email: 'friend@example.com' })
    expect(typeof other.joinedAt).toBe('number')
    expect(typeof other.lastSavedAt).toBe('number')
  })
})

describe('the allow list', () => {
  it('adds an email (cleaned up), lists it, and removes it', async () => {
    const { env, admin } = await adminAndFriend()
    expect((await call(env, 'POST', '/api/admin/allowed', { cookie: admin, body: { email: ' New@Example.com ' } })).status).toBe(200)
    const listed = await call(env, 'GET', '/api/admin/allowed', { cookie: admin })
    expect(listed.body.emails.map((each: { email: string }) => each.email)).toEqual(['friend@example.com', 'new@example.com'])

    expect((await call(env, 'DELETE', '/api/admin/allowed', { cookie: admin, body: { email: 'new@example.com' } })).status).toBe(200)
    const after = await call(env, 'GET', '/api/admin/allowed', { cookie: admin })
    expect(after.body.emails.map((each: { email: string }) => each.email)).toEqual(['friend@example.com'])
  })

  it('adding an email twice is fine', async () => {
    const { env, admin } = await adminAndFriend()
    expect((await call(env, 'POST', '/api/admin/allowed', { cookie: admin, body: { email: 'friend@example.com' } })).status).toBe(200)
  })

  it('turns down something that is not an email', async () => {
    const { env, admin } = await adminAndFriend()
    expect((await call(env, 'POST', '/api/admin/allowed', { cookie: admin, body: { email: 'not an email' } })).status).toBe(400)
    expect((await call(env, 'POST', '/api/admin/allowed', { cookie: admin, body: {} })).status).toBe(400)
  })

  it('taking an email off the list signs that player out too', async () => {
    const { env, admin, friend } = await adminAndFriend()
    await call(env, 'DELETE', '/api/admin/allowed', { cookie: admin, body: { email: 'friend@example.com' } })
    expect((await call(env, 'GET', '/api/save', { cookie: friend })).status).toBe(401)
  })
})

describe('POST /api/admin/gift', () => {
  it('puts a gift in the player’s waiting gifts', async () => {
    const { env, admin, friend } = await adminAndFriend()
    const given = await call(env, 'POST', '/api/admin/gift', { cookie: admin, body: { googleId: 'g-friend', tier: 'diamond', count: '5' } })
    expect(given.status).toBe(200)
    const waiting = await call(env, 'GET', '/api/gifts', { cookie: friend })
    expect(waiting.body.gifts).toEqual([{ id: expect.any(Number), tier: 'diamond', count: '5' }])
  })

  it('turns down a tier that is not money, a count that is not a whole number above 0, or one far too long', async () => {
    const { env, admin } = await adminAndFriend()
    for (const body of [
      { googleId: 'g-friend', tier: 'mithril', count: '5' },
      { googleId: 'g-friend', tier: 'gold', count: '0' },
      { googleId: 'g-friend', tier: 'gold', count: '-5' },
      { googleId: 'g-friend', tier: 'gold', count: '1.5' },
      { googleId: 'g-friend', tier: 'gold', count: '9'.repeat(31) },
      { googleId: 'g-friend', tier: 'gold', count: 5 },
    ]) {
      expect((await call(env, 'POST', '/api/admin/gift', { cookie: admin, body })).status).toBe(400)
    }
  })

  it('turns down a gift for an account that does not exist', async () => {
    const { env, admin } = await adminAndFriend()
    expect((await call(env, 'POST', '/api/admin/gift', { cookie: admin, body: { googleId: 'g-nobody', tier: 'gold', count: '5' } })).status).toBe(404)
  })
})

describe('POST /api/admin/accounts/remove', () => {
  it('deletes the account, its sessions, save and gifts, and takes it off the allow list', async () => {
    const { env, admin, friend } = await adminAndFriend()
    await call(env, 'PUT', '/api/save', { cookie: friend, body: { a: 1 } })
    await call(env, 'POST', '/api/admin/gift', { cookie: admin, body: { googleId: 'g-friend', tier: 'gold', count: '5' } })

    expect((await call(env, 'POST', '/api/admin/accounts/remove', { cookie: admin, body: { googleId: 'g-friend' } })).status).toBe(200)

    const rowsLeft = (table: string) => env.DB.raw.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE google_id = ?`).get('g-friend')?.n
    expect([rowsLeft('players'), rowsLeft('sessions'), rowsLeft('saves'), rowsLeft('gifts')]).toEqual([0, 0, 0, 0])
    expect((await call(env, 'GET', '/api/admin/allowed', { cookie: admin })).body.emails).toEqual([])
    expect((await call(env, 'GET', '/api/save', { cookie: friend })).status).toBe(401)
  })

  it('will not remove the admin’s own account', async () => {
    const { env, admin } = await adminAndFriend()
    expect((await call(env, 'POST', '/api/admin/accounts/remove', { cookie: admin, body: { googleId: 'g-owner' } })).status).toBe(400)
  })

  it('answers 404 for an account that does not exist', async () => {
    const { env, admin } = await adminAndFriend()
    expect((await call(env, 'POST', '/api/admin/accounts/remove', { cookie: admin, body: { googleId: 'g-nobody' } })).status).toBe(404)
  })
})
