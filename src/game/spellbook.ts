/**
 * The spellbook: learning spells and miracles at the temple.
 *
 * Each adventurer keeps a list of what they've learned (adventurer.spells).
 * Learning costs copper and needs stats: Intelligence for a spell, Faith for
 * a miracle (see battle/spells.ts for each one's numbers). What's learned
 * stays learned, even if a respec lowers the stat later.
 */
import type { LearnSpellAction } from './actions'
import { findAdventurer, replaceAdventurer, type Adventurer } from './adventurers'
import { isSpellId, SPELLS, type SpellId } from './battle/spells'
import { priceAfterCharisma } from './charisma'
import type { GameState } from './gameState'
import type { StatName } from './stats'

/** What learning the spell costs this player, after their best Charisma discount. */
export function spellPrice(state: GameState, spell: SpellId): number {
  return priceAfterCharisma(state, SPELLS[spell].price)
}

/** True if the adventurer has the stats to learn the spell and doesn't know it yet. */
export function canLearn(adventurer: Adventurer, spell: SpellId): boolean {
  return !adventurer.spells.includes(spell) && meetsLearnNeeds(adventurer, spell)
}

/** True if every stat the spell needs to learn is high enough. */
export function meetsLearnNeeds(adventurer: Adventurer, spell: SpellId): boolean {
  const needs = Object.entries(SPELLS[spell].learnNeeds) as [StatName, number][]
  return needs.every(([stat, lowest]) => adventurer.stats[stat] >= lowest)
}

/** Pays for a spell and adds it to what the adventurer knows. Nothing changes if they can't learn it or the player can't pay. */
export function learnSpell(state: GameState, action: LearnSpellAction): GameState {
  const adventurer = findAdventurer(state.adventurers, action.adventurer)
  if (!adventurer || !isSpellId(action.spell) || !canLearn(adventurer, action.spell)) return state
  const price = spellPrice(state, action.spell)
  if (state.copper < price) return state
  const taught = { ...adventurer, spells: [...adventurer.spells, action.spell] }
  return { ...state, copper: state.copper - price, adventurers: replaceAdventurer(state.adventurers, taught) }
}
