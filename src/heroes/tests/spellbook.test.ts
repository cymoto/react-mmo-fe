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

  it('a miracle needs enough Faith to learn; the miracles are Heal, Greater Heal, Revive, Determination, Haste and Barrier', () => {
    const miracles = Object.values(SPELLS).filter((info) => info.school === 'miracle')
    expect(miracles.map((info) => info.name)).toEqual(['Heal', 'Greater Heal', 'Revive', 'Determination', 'Haste', 'Barrier'])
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

  it('teaches a spell once the kingdom has unlocked it', () => {
    const game = gameWithAdventurer({ stats: smartStats }, { copper: 50_000n, unlockedSpells: ['lightning-bolt'] })
    expect(firstAdventurer(applyAction(game, learn('lightning-bolt'))).spells).toEqual(['lightning-bolt'])
  })

  it('haste is a miracle now: it needs Faith, not Intelligence', () => {
    expect(SPELLS.haste).toMatchObject({ school: 'miracle', pays: 'divinity', power: 'miraclePower', castAgility: 0 })
    expect(SPELLS.haste.learnNeeds).toEqual({ faith: 4 })
  })

  it('adds a new spell after the ones already known', () => {
    const game = gameWithAdventurer({ stats: { ...smartStats, faith: 3 }, spells: ['heal'] }, { copper: 50_000n })
    expect(firstAdventurer(applyAction(game, learn('firebolt'))).spells).toEqual(['heal', 'firebolt'])
  })

  // A lesson that can't happen changes nothing.
  it.each([
    ['without the stats', () => gameWithAdventurer({}, { copper: 50_000n }), learn('firebolt')],
    ['without the copper', () => gameWithAdventurer({ stats: smartStats }, { copper: 10n }), learn('firebolt')],
    // Fireball needs Intelligence 5, so 4 isn't enough.
    ['for a spell they can’t learn yet', () => gameWithAdventurer({ stats: smartStats }, { copper: 50_000n }), learn('fireball')],
    ['for an adventurer who isn’t on the roster', () => gameWithAdventurer({ stats: smartStats }, { copper: 50_000n }), learn('firebolt', 'nobody')],
    ['for a spell that does not exist', () => gameWithAdventurer({ stats: smartStats }, { copper: 50_000n }), learn('summon-dragon')],
    // Lightning Bolt needs Intelligence 4 (they have it), but the kingdom hasn't unlocked it at the Magic Academy.
    ['for a spell the kingdom hasn’t unlocked', () => gameWithAdventurer({ stats: smartStats }, { copper: 50_000n }), learn('lightning-bolt')],
  ])('does nothing %s', (_why, makeGame, action) => {
    const game = makeGame()
    expect(applyAction(game, action)).toEqual(game)
  })
})

describe('a unique hero with Fae talents (Vairess)', () => {
  it('learns no spells or miracles (n: her Fae talents take their place)', () => {
    const vairess = makeTestAdventurer({ uniqueHeroId: 'vairess', stats: smartStats })
    expect(canLearn(vairess, 'firebolt')).toBe(false)
    expect(canLearn(makeTestAdventurer({ uniqueHeroId: 'noelani', stats: smartStats }), 'firebolt')).toBe(true)
  })
})
