/**
 * The spellbook: learning spells and miracles at the temple.
 *
 * Each adventurer keeps a list of what they've learned (adventurer.spells).
 * Learning costs copper and needs stats: Intelligence for a spell, Faith for
 * a miracle (see battle/spells.ts for each one's numbers). What's learned
 * stays learned, even if a respec lowers the stat later.
 *
 * The kingdom also has to have unlocked the spell first, at the Magic Academy or
 * the Temple (see spellTrees/spellTrees.ts); Heal and Firebolt start unlocked.
 */
import type { LearnSpellAction } from '../core/actions'
import { findAdventurer, saveAdventurer, type Adventurer } from './adventurers'
import { isSpellId, SPELLS, type SpellId } from '../battle/magic/spells'
import type { GameState } from '../core/gameState'
import { meetsStatNeeds } from './stats'
import { canAfford, pay } from '../economy/wallet'
import { isUnlocked } from '../spellTrees/spellTrees'
import { uniqueHeroOf } from '../uniqueHeroes/uniqueGear'

/** What learning the spell costs, in copper. */
export const spellPrice = (spell: SpellId): number => {
  return SPELLS[spell].price
}

/**
 * True if the adventurer has the stats to learn the spell and doesn't know it yet. A unique hero with
 * Fae talents (Vairess) learns none: her talents take the place of spells and miracles (n).
 */
export const canLearn = (adventurer: Adventurer, spell: SpellId): boolean => {
  return !hasFaeTalents(adventurer) && !knowsSpell(adventurer, spell) && meetsLearnNeeds(adventurer, spell)
}

/** True for a unique hero whose kit has Fae talents (see src/config/uniqueHeroes.ts). */
const hasFaeTalents = (adventurer: Adventurer): boolean => {
  return (uniqueHeroOf(adventurer)?.talents?.length ?? 0) > 0
}

/** True if every stat the spell needs to learn is high enough. */
export const meetsLearnNeeds = (adventurer: Adventurer, spell: SpellId): boolean => {
  return meetsStatNeeds(adventurer.stats, SPELLS[spell].learnNeeds)
}

/** True if the adventurer has already learned the spell. */
const knowsSpell = (adventurer: Adventurer, spell: SpellId): boolean => {
  return adventurer.spells.includes(spell)
}

/**
 * Pays for a spell and adds it to what the adventurer knows.
 * Nothing changes if the adventurer or spell doesn't exist, the kingdom hasn't unlocked it,
 * they can't learn it, or the player can't pay.
 */
export const learnSpell = (state: GameState, action: LearnSpellAction): GameState => {
  const adventurer = findAdventurer(state.adventurers, action.adventurer)
  if (!adventurer || !isSpellId(action.spell) || !isUnlocked(state, action.spell) || !canLearn(adventurer, action.spell)) return state
  const price = spellPrice(action.spell)
  if (!canAfford(state, price)) return state
  return saveAdventurer(pay(state, price), withSpellLearned(adventurer, action.spell))
}

/** A copy of the adventurer with the spell added to the end of their list. */
const withSpellLearned = (adventurer: Adventurer, spell: SpellId): Adventurer => {
  return { ...adventurer, spells: [...adventurer.spells, spell] }
}
