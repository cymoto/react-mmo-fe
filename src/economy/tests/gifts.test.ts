import { describe, expect, it } from 'vitest'
import { applyAction } from '../../core/applyAction'
import { LOCAL_PLAYER } from '../../core/actions'
import { createNewGame, type GameState } from '../../core/gameState'
import { moneyOf } from '../money'
import { readSave, writeSave } from '../../core/saving/saveFormat'
import { giftAmount, MAX_REMEMBERED_GIFTS, type ReceivedGift } from '../gifts'

/** A new game with no money, so a test can count exactly what a gift adds. */
function newGame(): GameState {
  return { ...createNewGame(0), copper: 0n }
}

/** The game after its sync hands it these gifts. */
function receive(state: GameState, gifts: ReceivedGift[]): GameState {
  return applyAction(state, { type: 'receiveGifts', gifts, player: LOCAL_PLAYER })
}

describe('receiveGifts', () => {
  it('adds each gift to the wallet: 5 gold, 5 diamond', () => {
    const after = receive(newGame(), [
      { id: 1, tier: 'gold', count: '5' },
      { id: 2, tier: 'diamond', count: '5' },
    ])
    expect(after.copper).toBe(moneyOf(5, 'gold') + moneyOf(5, 'diamond'))
  })

  it('leaves a note of what came in, for the screen to show', () => {
    const after = receive(newGame(), [{ id: 1, tier: 'gold', count: '5' }])
    expect(after.giftBox?.note).toBe(moneyOf(5, 'gold'))
  })

  it('adds a later gift to a note not yet dismissed', () => {
    const first = receive(newGame(), [{ id: 1, tier: 'gold', count: '5' }])
    const second = receive(first, [{ id: 2, tier: 'gold', count: '2' }])
    expect(second.giftBox?.note).toBe(moneyOf(7, 'gold'))
  })

  it('never adds the same gift twice, so a sync that runs again is harmless', () => {
    const once = receive(newGame(), [{ id: 1, tier: 'gold', count: '5' }])
    const twice = receive(once, [{ id: 1, tier: 'gold', count: '5' }])
    expect(twice.copper).toBe(moneyOf(5, 'gold'))
    expect(twice.giftBox?.note).toBe(moneyOf(5, 'gold'))
  })

  it('skips a gift with a tier or count it can’t read', () => {
    const after = receive(newGame(), [
      { id: 1, tier: 'mithril', count: '5' },
      { id: 2, tier: 'gold', count: 'lots' },
      { id: 3, tier: 'gold', count: '-5' },
    ])
    expect(after.copper).toBe(0n)
    expect(after.giftBox?.note ?? null).toBeNull()
  })

  it('remembers only the newest gift ids', () => {
    const gifts = Array.from({ length: MAX_REMEMBERED_GIFTS + 5 }, (_, i) => ({ id: i + 1, tier: 'copper', count: '1' }))
    const after = receive(newGame(), gifts)
    expect(after.giftBox?.receivedIds).toHaveLength(MAX_REMEMBERED_GIFTS)
    expect(after.giftBox?.receivedIds.at(-1)).toBe(MAX_REMEMBERED_GIFTS + 5)
  })

  it('changes nothing with no gifts', () => {
    const state = newGame()
    expect(receive(state, [])).toBe(state)
  })
})

describe('the gift box in a save', () => {
  it('is saved and read back, note and ids included', () => {
    const got = receive(newGame(), [{ id: 7, tier: 'diamond', count: '5' }])
    expect(readSave(writeSave(got))?.giftBox).toEqual({ note: moneyOf(5, 'diamond'), receivedIds: [7] })
  })

  it('is simply missing in a save from before gifts', () => {
    expect(readSave(writeSave(newGame()))?.giftBox).toBeUndefined()
  })
})

describe('dismissGiftNote', () => {
  it('hides the note and keeps the money', () => {
    const got = receive(newGame(), [{ id: 1, tier: 'gold', count: '5' }])
    const after = applyAction(got, { type: 'dismissGiftNote', player: LOCAL_PLAYER })
    expect(after.giftBox?.note).toBeNull()
    expect(after.copper).toBe(moneyOf(5, 'gold'))
  })
})

describe('giftAmount', () => {
  it('is the gift as money, exact even far past what a plain number can count', () => {
    expect(giftAmount({ id: 1, tier: 'bronze', count: '3' })).toBe(300n)
    expect(giftAmount({ id: 1, tier: 'redDiamond', count: '12345678901234567890' })).toBe(12345678901234567890n * 10n ** 36n)
  })

  it('is null for a tier or count it can’t read', () => {
    expect(giftAmount({ id: 1, tier: 'toString', count: '3' })).toBeNull()
    expect(giftAmount({ id: 1, tier: 'gold', count: '3.5' })).toBeNull()
    expect(giftAmount({ id: 1, tier: 'gold', count: '0' })).toBeNull()
  })
})
