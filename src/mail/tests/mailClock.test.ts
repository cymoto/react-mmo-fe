import { describe, expect, it } from 'vitest'
import { MAX_OPEN_TRADE_OFFERS, TRADE_OFFER_EVERY_MS, TRADE_OFFER_LIFETIME_MS } from '../../config/mail'
import { createNewGame } from '../../core/gameState'
import { advanceMail } from '../mailClock'
import { makeTestOffer } from './testOffer'

const HOUR = 60 * 60 * 1000

describe('advanceMail', () => {
  it('sends nothing before the first half hour', () => {
    const after = advanceMail(createNewGame(0, 1), TRADE_OFFER_EVERY_MS - 1)
    expect(after.mail.letters).toEqual([])
  })

  it('brings trade offers now and then, each sent on the half hour', () => {
    const after = advanceMail(createNewGame(0, 1), 2 * HOUR)
    expect(after.mail.letters.length).toBeGreaterThan(0)
    for (const letter of after.mail.letters) expect(letter.sentAt % TRADE_OFFER_EVERY_MS).toBe(0)
  })

  it('gives every letter its own id', () => {
    const after = advanceMail(createNewGame(0, 1), 2 * HOUR)
    const ids = after.mail.letters.map((letter) => letter.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('never has more open offers than the limit', () => {
    let game = createNewGame(0, 1)
    for (let time = 0; time < 48 * HOUR; time += TRADE_OFFER_EVERY_MS) {
      game = advanceMail(game, time)
      expect(game.mail.letters.length).toBeLessThanOrEqual(MAX_OPEN_TRADE_OFFERS)
    }
  })

  it('rolls no dice while the inbox is full, so a full inbox doesn’t use up rolls', () => {
    const game = createNewGame(0, 1)
    const neverRunsOut = Array.from({ length: MAX_OPEN_TRADE_OFFERS }, (_, i) => makeTestOffer({ id: `m${i}`, expiresAt: 1e15 }))
    const full = { ...game, mail: { ...game.mail, letters: neverRunsOut } }
    const after = advanceMail(full, 10 * HOUR)
    expect(after.mail.seed).toBe(full.mail.seed)
    expect(after.mail.letters).toEqual(neverRunsOut)
  })

  it('numbers new letters on from the inbox’s next letter number', () => {
    const game = createNewGame(0, 1)
    let after = { ...game, mail: { ...game.mail, nextLetterNumber: 40 } }
    // Half hour by half hour until the first letter comes.
    for (let time = TRADE_OFFER_EVERY_MS; after.mail.letters.length === 0 && time <= 24 * HOUR; time += TRADE_OFFER_EVERY_MS) after = advanceMail(after, time)
    expect(after.mail.letters.map((letter) => letter.id)).toEqual(['m40'])
    expect(after.mail.nextLetterNumber).toBe(41)
  })

  it('takes back offers once they run out', () => {
    const game = createNewGame(0, 1)
    const old = makeTestOffer({ id: 'old', sentAt: 0, expiresAt: TRADE_OFFER_LIFETIME_MS })
    const withOld = { ...game, mail: { ...game.mail, letters: [old] } }
    expect(advanceMail(withOld, TRADE_OFFER_LIFETIME_MS - 1).mail.letters.map((l) => l.id)).toContain('old')
    expect(advanceMail(withOld, TRADE_OFFER_LIFETIME_MS).mail.letters.map((l) => l.id)).not.toContain('old')
  })

  it('gives the same mail run once for 6 hours as run every minute', () => {
    const start = createNewGame(0, 9)
    let stepped = start
    for (let time = 0; time <= 6 * HOUR; time += 60 * 1000) stepped = advanceMail(stepped, time)
    expect(advanceMail(start, 6 * HOUR).mail).toEqual(stepped.mail)
  })

  it('rolls its own dice, so the rest of the game rolls the same as before', () => {
    const game = createNewGame(0, 1)
    expect(advanceMail(game, 10 * HOUR).seed).toBe(game.seed)
  })

  it('changes nothing if the time is not after its clock', () => {
    const game = createNewGame(5000, 1)
    expect(advanceMail(game, 4000)).toBe(game)
  })
})
