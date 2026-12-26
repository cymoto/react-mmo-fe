import { describe, expect, it } from 'vitest'
import { LOCAL_PLAYER } from '../../core/actions'
import { applyAction } from '../../core/applyAction'
import { createNewGame, type GameState } from '../../core/gameState'
import { unreadCount } from '../inbox'
import { makeTestOffer } from './testOffer'

const HOUR = 60 * 60 * 1000

/** A new game with two unread offers in the inbox and plenty of copper. */
function gameWithTwoOffers(): GameState {
  const game = { ...createNewGame(0, 1), copper: 5000n }
  return { ...game, mail: { ...game.mail, letters: [makeTestOffer({ id: 'm1' }), makeTestOffer({ id: 'm2' })] } }
}

describe('mail through applyAction', () => {
  it('ticks bring trade offers into the inbox over time', () => {
    const after = applyAction(createNewGame(0, 1), { type: 'tick', now: 3 * HOUR, player: LOCAL_PLAYER })
    expect(after.mail.letters.length).toBeGreaterThan(0)
    expect(unreadCount(after.mail)).toBe(after.mail.letters.length)
  })

  it('opening the game again catches the mail up too', () => {
    const after = applyAction(createNewGame(0, 1), { type: 'resume', now: 3 * HOUR, player: LOCAL_PLAYER })
    expect(after.mail.clock).toBe(3 * HOUR)
  })

  it('accepts a trade', () => {
    const after = applyAction(gameWithTwoOffers(), { type: 'acceptTrade', letter: 'm1', player: LOCAL_PLAYER })
    expect(after.copper).toBe(4000n)
    expect(after.mail.letters.map((letter) => letter.id)).toEqual(['m2'])
  })

  it('denies a trade', () => {
    const after = applyAction(gameWithTwoOffers(), { type: 'denyTrade', letter: 'm2', player: LOCAL_PLAYER })
    expect(after.mail.letters.map((letter) => letter.id)).toEqual(['m1'])
  })

  it('marks the mail read', () => {
    const after = applyAction(gameWithTwoOffers(), { type: 'markMailRead', player: LOCAL_PLAYER })
    expect(unreadCount(after.mail)).toBe(0)
  })
})
