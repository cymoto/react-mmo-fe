import { describe, expect, it } from 'vitest'
import { applyAction } from '../../core/applyAction'
import { createNewGame, type GameState } from '../../core/gameState'
import { LOCAL_PLAYER, type Action } from '../../core/actions'
import { SPELL_IDS, SPELLS, type SpellId } from '../../battle/magic/spells'
import { FREE_SPELLS, SPELL_TREES, UNLOCK_PRICES } from '../../config/spellTrees'
import { canUnlock, isUnlocked, unlockPrice, unlockResource, unlockStatus } from '../spellTrees'

/** A new game whose kingdom holds this many magic crystals and reverence. */
const gameWith = (crystals: number, reverence: number, unlockedSpells?: SpellId[]): GameState => {
  const game = createNewGame(0)
  return { ...game, unlockedSpells, map: { ...game.map, supplies: { ...game.map.supplies, crystals, reverence } } }
}

/** An unlockSpell action (the spell can be made up, to check the rule turns it away). */
const unlock = (spell: string): Action => ({ type: 'unlockSpell', spell, player: LOCAL_PLAYER }) as unknown as Action

describe('the trees (config)', () => {
  it('the temple has a heal path and a Determination path', () => {
    expect(SPELL_TREES.miracle.map((path) => path.steps)).toEqual([
      ['heal', 'greater-heal', 'revive'],
      ['determination', 'haste', 'barrier'],
    ])
  })

  it('the magic academy has fire, lightning and ice paths', () => {
    expect(SPELL_TREES.spell.map((path) => path.name)).toEqual(['Fire', 'Lightning', 'Ice'])
    expect(SPELL_TREES.spell.map((path) => path.steps)).toEqual([['firebolt', 'fireball'], ['lightning-bolt'], ['ice-wall']])
  })

  it('puts every spell and miracle in exactly one path of its own school', () => {
    for (const spell of SPELL_IDS) {
      const paths = SPELL_TREES[SPELLS[spell].school].filter((path) => path.steps.includes(spell))
      expect(paths, spell).toHaveLength(1)
    }
  })
})

describe('unlockPrice and unlockResource', () => {
  it('costs 100, then 300, then 900 along a path', () => {
    expect(UNLOCK_PRICES).toEqual([100, 300, 900])
    expect(unlockPrice('determination')).toBe(100)
    expect(unlockPrice('haste')).toBe(300)
    expect(unlockPrice('barrier')).toBe(900)
    expect(unlockPrice('greater-heal')).toBe(300)
  })

  it('Heal and Firebolt are free: they start unlocked', () => {
    expect(FREE_SPELLS).toEqual(['heal', 'firebolt'])
    expect(unlockPrice('heal')).toBe(0)
    expect(unlockPrice('firebolt')).toBe(0)
  })

  it('spells are unlocked with magic crystals, miracles with reverence', () => {
    expect(unlockResource('fireball')).toBe('crystals')
    expect(unlockResource('revive')).toBe('reverence')
  })
})

describe('isUnlocked', () => {
  it('a new game has only Heal and Firebolt unlocked', () => {
    const game = createNewGame(0)
    expect(SPELL_IDS.filter((spell) => isUnlocked(game, spell))).toEqual(['firebolt', 'heal'])
  })

  it('counts the spells the kingdom has unlocked', () => {
    expect(isUnlocked(gameWith(0, 0, ['lightning-bolt']), 'lightning-bolt')).toBe(true)
  })
})

describe('canUnlock and unlockStatus', () => {
  it('needs the step before it unlocked first', () => {
    const rich = gameWith(5_000, 5_000)
    expect(canUnlock(rich, 'greater-heal')).toBe(true)
    expect(canUnlock(rich, 'revive')).toBe(false)
    expect(unlockStatus(rich, 'revive')).toBe('locked')
    expect(unlockStatus(rich, 'greater-heal')).toBe('unlockable')
    expect(unlockStatus(rich, 'heal')).toBe('unlocked')
  })

  it('needs enough of the supply in the kingdom', () => {
    expect(canUnlock(gameWith(99, 5_000), 'lightning-bolt')).toBe(false)
    expect(canUnlock(gameWith(100, 0), 'lightning-bolt')).toBe(true)
    // Not enough to pay is still "unlockable": the button shows, greyed out.
    expect(unlockStatus(gameWith(0, 0), 'lightning-bolt')).toBe('unlockable')
  })

  it('can’t unlock something already unlocked', () => {
    expect(canUnlock(gameWith(5_000, 5_000), 'heal')).toBe(false)
  })
})

describe('unlockSpell', () => {
  it('pays the supply and unlocks it for the whole kingdom', () => {
    const after = applyAction(gameWith(150, 0), unlock('lightning-bolt'))
    expect(isUnlocked(after, 'lightning-bolt')).toBe(true)
    expect(after.map.supplies.crystals).toBe(50)
  })

  it('opens the next step of the path', () => {
    const once = applyAction(gameWith(0, 2_000), unlock('determination'))
    const twice = applyAction(once, unlock('haste'))
    expect(twice.unlockedSpells).toEqual(['determination', 'haste'])
    expect(twice.map.supplies.reverence).toBe(2_000 - 100 - 300)
    expect(unlockStatus(twice, 'barrier')).toBe('unlockable')
  })

  it.each([
    ['without enough supply', gameWith(10, 10), 'fireball'],
    ['before the step before it', gameWith(5_000, 5_000), 'barrier'],
    ['for a spell that’s already unlocked', gameWith(5_000, 5_000), 'firebolt'],
    ['for a spell that does not exist', gameWith(5_000, 5_000), 'summon-dragon'],
  ])('does nothing %s', (_why, game, spell) => {
    expect(applyAction(game, unlock(spell))).toEqual(game)
  })
})
