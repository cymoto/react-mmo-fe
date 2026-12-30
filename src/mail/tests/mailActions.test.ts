import { describe, expect, it } from 'vitest'
import { LOCAL_PLAYER } from '../../core/actions'
import { applyAction } from '../../core/applyAction'
import { createNewGame, type GameState } from '../../core/gameState'
import { makeTestOffer } from './testOffer'

/** A new game with two unread offers in the inbox and plenty of copper. */
const gameWithTwoOffers = (): GameState => {
  const game = { ...createNewGame(0, 1), copper: 5000n }
  return { ...game, mail: { ...game.mail, letters: [makeTestOffer({ id: 'm1' }), makeTestOffer({ id: 'm2' })] } }
}

// (Ticks, opening the game again and markMailRead are checked in src/core/tests/applyAction.test.ts,
// and letters arriving over time in mailClock.test.ts.)
describe('mail through applyAction', () => {
  it('accepts a trade', () => {
    const after = applyAction(gameWithTwoOffers(), { type: 'acceptTrade', letter: 'm1', player: LOCAL_PLAYER })
    expect(after.copper).toBe(4000n)
    expect(after.mail.letters.map((letter) => letter.id)).toEqual(['m2'])
  })

  it('denies a trade', () => {
    const after = applyAction(gameWithTwoOffers(), { type: 'denyTrade', letter: 'm2', player: LOCAL_PLAYER })
    expect(after.mail.letters.map((letter) => letter.id)).toEqual(['m1'])
  })
})
