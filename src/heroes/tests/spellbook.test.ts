import { describe, expect, it } from 'vitest'
import { LOCAL_PLAYER } from '../../core/actions'
import type { Adventurer } from '../adventurers'
import { applyAction } from '../../core/applyAction'
import { SPELLS } from '../../battle/spells'
import { createNewGame, type GameState } from '../../core/gameState'
import { canLearn, spellPrice } from '../spellbook'
import { makeTestAdventurer } from './testAdventurer'

const baseStats = makeTestAdventurer().stats

/** A game with one adventurer (a1) and some copper. */
function gameWith(adventurer: Partial<Adventurer>, copper = 10_000): GameState {
  return { ...createNewGame(0), copper, adventurers: [makeTestAdventurer(adventurer)] }
}
const learn = (spell: string, adventurer = 'a1') => ({ type: 'learnSpell', adventurer, spell, player: LOCAL_PLAYER }) as never

describe('canLearn', () => {
  it('a spell needs enough Intelligence to learn', () => {
    expect(SPELLS.firebolt.school).toBe('spell')
    expect(canLearn(makeTestAdventurer({ stats: { ...baseStats, intelligence: 3 } }), 'firebolt')).toBe(true)
    expect(canLearn(makeTestAdventurer({ stats: { ...baseStats, intelligence: 2 } }), 'firebolt')).toBe(false)
  })

  it('a miracle needs enough Faith to learn; the miracles are Heal, Barrier and Revive', () => {
    const miracles = Object.values(SPELLS).filter((info) => info.school === 'miracle')
    expect(miracles.map((info) => info.name)).toEqual(['Heal', 'Barrier', 'Revive'])
    expect(canLearn(makeTestAdventurer({ stats: { ...baseStats, faith: 3 } }), 'heal')).toBe(true)
    expect(canLearn(makeTestAdventurer({ stats: { ...baseStats, faith: 2 } }), 'heal')).toBe(false)
  })

  it('a spell already known can’t be learned again', () => {
    expect(canLearn(makeTestAdventurer({ stats: { ...baseStats, intelligence: 5 }, spells: ['firebolt'] }), 'firebolt')).toBe(false)
  })
})

describe('learnSpell', () => {
  it('pays the price and adds the spell to what the adventurer knows', () => {
    const game = gameWith({ stats: { ...baseStats, intelligence: 4 } })
    const after = applyAction(game, learn('firebolt'))
    expect(after.adventurers[0].spells).toEqual(['firebolt'])
    expect(after.copper).toBe(10_000 - spellPrice('firebolt'))
  })

  it('does nothing without the stats, the copper, a real spell or a real adventurer', () => {
    const weak = gameWith({})
    expect(applyAction(weak, learn('firebolt'))).toEqual(weak)
    const poor = gameWith({ stats: { ...baseStats, intelligence: 4 } }, 10)
    expect(applyAction(poor, learn('firebolt'))).toEqual(poor)
    const smart = gameWith({ stats: { ...baseStats, intelligence: 4 } })
    expect(applyAction(smart, learn('fireball'))).toEqual(smart)
    expect(applyAction(smart, learn('firebolt', 'nobody'))).toEqual(smart)
  })
})
