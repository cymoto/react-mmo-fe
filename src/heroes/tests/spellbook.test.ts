import { describe, expect, it } from 'vitest'
import { applyAction } from '../../core/applyAction'
import { SPELLS } from '../../battle/magic/spells'
import { canLearn, meetsLearnNeeds, spellPrice } from '../spellbook'
import { makeTestAdventurer } from './testAdventurer'
import { firstAdventurer, gameWithAdventurer, testAction } from './testGame'
import { subtractMoney } from '../../economy/money'

/** The test adventurer's stats: 1 in every stat. */
const baseStats = makeTestAdventurer().stats

/** Stats with enough Intelligence (4) to learn Firebolt, which needs 3. */
const smartStats = { ...baseStats, intelligence: 4 }

/** A learnSpell action for adventurer a1 (or another id). */
const learn = (spell: string, adventurer = 'a1') => testAction('learnSpell', { spell, adventurer })

describe('spellPrice', () => {
  it('is the price listed for the spell', () => {
    expect(spellPrice('firebolt')).toBe(SPELLS.firebolt.price)
  })
})

describe('meetsLearnNeeds', () => {
  it('only checks the stats, not whether the spell is known already', () => {
    const knowsIt = makeTestAdventurer({ stats: smartStats, spells: ['firebolt'] })
    expect(meetsLearnNeeds(knowsIt, 'firebolt')).toBe(true)
  })
})

describe('canLearn', () => {
  it('a spell needs enough Intelligence to learn', () => {
    expect(SPELLS.firebolt.school).toBe('spell')
    expect(canLearn(makeTestAdventurer({ stats: { ...baseStats, intelligence: 3 } }), 'firebolt')).toBe(true)
    expect(canLearn(makeTestAdventurer({ stats: { ...baseStats, intelligence: 2 } }), 'firebolt')).toBe(false)
  })

  it('a miracle needs enough Faith to learn; the miracles are Heal, Barrier, Revive and Determination', () => {
    const miracles = Object.values(SPELLS).filter((info) => info.school === 'miracle')
    expect(miracles.map((info) => info.name)).toEqual(['Heal', 'Barrier', 'Revive', 'Determination'])
    expect(canLearn(makeTestAdventurer({ stats: { ...baseStats, faith: 3 } }), 'heal')).toBe(true)
    expect(canLearn(makeTestAdventurer({ stats: { ...baseStats, faith: 2 } }), 'heal')).toBe(false)
  })

  it('a spell already known can’t be learned again', () => {
    expect(canLearn(makeTestAdventurer({ stats: { ...baseStats, intelligence: 5 }, spells: ['firebolt'] }), 'firebolt')).toBe(false)
  })
})

describe('learnSpell', () => {
  it('pays the price and adds the spell to what the adventurer knows', () => {
    const game = gameWithAdventurer({ stats: smartStats }, { copper: 50_000n })
    const after = applyAction(game, learn('firebolt'))
    expect(firstAdventurer(after).spells).toEqual(['firebolt'])
    expect(after.copper).toBe(subtractMoney(50_000, spellPrice('firebolt')))
  })

  it('adds a new spell after the ones already known', () => {
    const game = gameWithAdventurer({ stats: { ...smartStats, faith: 3 }, spells: ['heal'] }, { copper: 50_000n })
    expect(firstAdventurer(applyAction(game, learn('firebolt'))).spells).toEqual(['heal', 'firebolt'])
  })

  it('does nothing without the stats', () => {
    const weak = gameWithAdventurer({}, { copper: 50_000n })
    expect(applyAction(weak, learn('firebolt'))).toEqual(weak)
  })

  it('does nothing without the copper', () => {
    const poor = gameWithAdventurer({ stats: smartStats }, { copper: 10n })
    expect(applyAction(poor, learn('firebolt'))).toEqual(poor)
  })

  it('does nothing for a spell they can’t learn yet or an adventurer who isn’t on the roster', () => {
    const smart = gameWithAdventurer({ stats: smartStats }, { copper: 50_000n })
    // Fireball needs Intelligence 5, so 4 isn't enough.
    expect(applyAction(smart, learn('fireball'))).toEqual(smart)
    expect(applyAction(smart, learn('firebolt', 'nobody'))).toEqual(smart)
  })

  it('does nothing for a spell that does not exist', () => {
    const smart = gameWithAdventurer({ stats: smartStats }, { copper: 50_000n })
    expect(applyAction(smart, learn('summon-dragon'))).toEqual(smart)
  })
})
