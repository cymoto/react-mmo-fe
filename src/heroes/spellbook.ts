/**
 * The spellbook: learning spells and miracles at the temple.
 *
 * Each adventurer keeps a list of what they've learned (adventurer.spells).
 * Learning costs copper and needs stats: Intelligence for a spell, Faith for
 * a miracle (see battle/spells.ts for each one's numbers). What's learned
 * stays learned, even if a respec lowers the stat later.
 */
import type { LearnSpellAction } from '../core/actions'
import { findAdventurer, replaceAdventurer, type Adventurer } from './adventurers'
import { isSpellId, SPELLS, type SpellId } from '../battle/spells'
import type { GameState } from '../core/gameState'
import { meetsStatNeeds } from './stats'

/** What learning the spell costs, in copper. */
export function spellPrice(spell: SpellId): number {
  return SPELLS[spell].price
}

/** True if the adventurer has the stats to learn the spell and doesn't know it yet. */
export function canLearn(adventurer: Adventurer, spell: SpellId): boolean {
  return !knowsSpell(adventurer, spell) && meetsLearnNeeds(adventurer, spell)
}

/** True if every stat the spell needs to learn is high enough. */
export function meetsLearnNeeds(adventurer: Adventurer, spell: SpellId): boolean {
  return meetsStatNeeds(adventurer.stats, SPELLS[spell].learnNeeds)
}

/** True if the adventurer has already learned the spell. */
function knowsSpell(adventurer: Adventurer, spell: SpellId): boolean {
  return adventurer.spells.includes(spell)
}

/**
 * Pays for a spell and adds it to what the adventurer knows.
 * Nothing changes if the adventurer or spell doesn't exist, they can't learn it, or the player can't pay.
 */
export function learnSpell(state: GameState, action: LearnSpellAction): GameState {
  const adventurer = findAdventurer(state.adventurers, action.adventurer)
  if (!adventurer || !isSpellId(action.spell) || !canLearn(adventurer, action.spell)) return state
  const price = spellPrice(action.spell)
  if (state.copper < price) return state
  const taught = withSpellLearned(adventurer, action.spell)
  return { ...state, copper: state.copper - price, adventurers: replaceAdventurer(state.adventurers, taught) }
}

/** A copy of the adventurer with the spell added to the end of their list. */
function withSpellLearned(adventurer: Adventurer, spell: SpellId): Adventurer {
  return { ...adventurer, spells: [...adventurer.spells, spell] }
}
