import { describe, expect, it } from 'vitest'
import { LOCAL_PLAYER } from '../../core/actions'
import { createNewGame, type GameState } from '../../core/gameState'
import type { TradeOffer } from '../tradeOffers'
import { applyAction } from '../../core/applyAction'
import { cantAcceptReason } from '../trading'
import { makeTestOffer } from './testOffer'
import { addMoney } from '../../economy/money'

/** A new game with these letters in its inbox. */
const gameWithLetters = (letters: TradeOffer[], changes: Partial<GameState> = {}): GameState => {
  const game = createNewGame(0, 1)
  return { ...game, ...changes, mail: { ...game.mail, letters } }
}

/** The same game with this much of one supply in the kingdom. */
const withSupply = (game: GameState, kind: keyof GameState['map']['supplies'], amount: number): GameState => {
  return { ...game, map: { ...game.map, supplies: { ...game.map.supplies, [kind]: amount } } }
}

// Accepting and denying go through applyAction, so these also check the actions reach the rules.
describe('accepting a trade', () => {
  const acceptTrade = (state: GameState, id: string) => applyAction(state, { type: 'acceptTrade', letter: id, player: LOCAL_PLAYER })

  it('pays what they want and gets what they give, and the letter leaves the inbox', () => {
    const game = gameWithLetters([makeTestOffer()], { copper: 1500n })
    const after = acceptTrade(game, 'm1')
    expect(after.copper).toBe(500n)
    expect(after.map.supplies.arrows).toBe(game.map.supplies.arrows + 100)
    expect(after.mail.letters).toEqual([])
  })

  it('works for supplies both ways', () => {
    const offer = makeTestOffer({ gives: { resource: 'crystals', amount: 30 }, wants: { resource: 'gunpowder', amount: 20 } })
    const stocked = withSupply(gameWithLetters([offer]), 'gunpowder', 25)
    const after = acceptTrade(stocked, 'm1')
    expect(after.map.supplies.gunpowder).toBe(5)
    expect(after.map.supplies.crystals).toBe(stocked.map.supplies.crystals + 30)
  })

  it('pays them in copper when that is what they give', () => {
    const offer = makeTestOffer({ gives: { resource: 'copper', amount: 900 }, wants: { resource: 'arrows', amount: 100 } })
    const stocked = withSupply(gameWithLetters([offer]), 'arrows', 100)
    const after = acceptTrade(stocked, 'm1')
    expect(after.copper).toBe(addMoney(stocked.copper, 900))
    expect(after.map.supplies.arrows).toBe(0)
  })

  it('is refused when you have too little of what they want, or the letter is not in the inbox', () => {
    const poor = gameWithLetters([makeTestOffer()], { copper: 999n })
    expect(acceptTrade(poor, 'm1')).toBe(poor)
    const rich = gameWithLetters([makeTestOffer()], { copper: 5000n })
    expect(acceptTrade(rich, 'm7')).toBe(rich)
  })
})

describe('why a trade cannot be accepted', () => {
  it('is null when you have enough, even with nothing to spare', () => {
    expect(cantAcceptReason(gameWithLetters([], { copper: 1000n }), makeTestOffer())).toBeNull()
  })

  it('names what you are short of', () => {
    expect(cantAcceptReason(gameWithLetters([], { copper: 10n }), makeTestOffer())).toBe('Not enough copper')
    const wantsArrows = makeTestOffer({ wants: { resource: 'arrows', amount: 5 } })
    expect(cantAcceptReason(gameWithLetters([]), wantsArrows)).toBe('Not enough arrows')
    const wantsCrystals = makeTestOffer({ wants: { resource: 'crystals', amount: 5 } })
    expect(cantAcceptReason(gameWithLetters([]), wantsCrystals)).toBe('Not enough magic crystals')
  })
})

describe('denying a trade', () => {
  it('takes the letter out of the inbox and changes nothing else', () => {
    const game = gameWithLetters([makeTestOffer({ id: 'm1' }), makeTestOffer({ id: 'm2' })], { copper: 5000n })
    const after = applyAction(game, { type: 'denyTrade', letter: 'm1', player: LOCAL_PLAYER })
    expect(after.mail.letters.map((letter) => letter.id)).toEqual(['m2'])
    expect(after.copper).toBe(5000n)
  })
})
