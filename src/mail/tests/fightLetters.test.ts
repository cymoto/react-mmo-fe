import { describe, expect, it } from 'vitest'
import { advanceMail } from '../mailClock'
import { createNewGame } from '../../core/gameState'
import { MAX_OPEN_TRADE_OFFERS, TRADE_OFFER_EVERY_MS } from '../../config/mail'
import { fightLetterTitle, letterForFight, withFightLetter, withoutFightLetter, type FightLetter } from '../fightLetters'
import { isTradeOffer, newInbox, withoutExpired } from '../inbox'
import { makeTestOffer } from './testOffer'

describe('letters about fights', () => {
  it('says which convoy was ambushed, or which village is under attack', () => {
    expect(fightLetterTitle('ambush', 'Ashford')).toBe('Your convoy from Ashford was ambushed')
    expect(fightLetterTitle('defense', 'Ashford')).toBe('Ashford is under attack')
  })

  it('comes into the inbox unread, with the next letter id and the fight it’s about', () => {
    const inbox = withFightLetter(newInbox(0, 1), { fight: 'f3', fightKind: 'ambush', villageName: 'Ashford', sentAt: 500 })
    const letter = inbox.letters[0] as FightLetter
    expect(letter).toEqual({ kind: 'fight', id: 'm1', fight: 'f3', fightKind: 'ambush', title: 'Your convoy from Ashford was ambushed', sentAt: 500, read: false })
    expect(inbox.nextLetterNumber).toBe(2)
    expect(letterForFight(inbox, 'f3')).toBe(letter)
  })

  it('leaves the inbox when its fight is over', () => {
    const inbox = withFightLetter(newInbox(0, 1), { fight: 'f3', fightKind: 'defense', villageName: 'Ashford', sentAt: 500 })
    expect(withoutFightLetter(inbox, 'f3').letters).toEqual([])
  })

  it('never runs out like a trade offer does', () => {
    const inbox = withFightLetter(newInbox(0, 1), { fight: 'f3', fightKind: 'defense', villageName: 'Ashford', sentAt: 500 })
    expect(withoutExpired(inbox, 1e15).letters).toHaveLength(1)
  })

  it('is told apart from a trade offer', () => {
    const inbox = withFightLetter(newInbox(0, 1), { fight: 'f3', fightKind: 'defense', villageName: 'Ashford', sentAt: 500 })
    expect(isTradeOffer(inbox.letters[0])).toBe(false)
    expect(isTradeOffer(makeTestOffer())).toBe(true)
  })

  it('doesn’t count toward the limit on open trade offers', () => {
    let inbox = newInbox(0, 1)
    for (let n = 0; n < MAX_OPEN_TRADE_OFFERS; n++) inbox = withFightLetter(inbox, { fight: `f${n}`, fightKind: 'defense', villageName: 'Ashford', sentAt: 0 })
    const after = advanceMail({ ...createNewGame(0, 1), mail: inbox }, 20 * TRADE_OFFER_EVERY_MS)
    expect(after.mail.letters.filter(isTradeOffer).length).toBeGreaterThan(0)
  })
})
