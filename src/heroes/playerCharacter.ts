/**
 * Your own character: the hero you make when a new game starts.
 *
 * Before anything else, a new game asks for a name, a look and how to spread
 * the stats: every stat starts at PLAYER_STAT_START (2) and you spend
 * PLAYER_STAT_POINTS (8) more however you like (see src/config/playerCharacter.ts).
 *
 * Your character is an adventurer on the roster like any other (gear and level-ups
 * in the Barracks work the same), with three differences:
 * - they go on every quest, on top of the party you pick (see quests/questStart.ts),
 * - if they fall on a quest, the quest fails (see quests/activeQuest.ts),
 * - they can't be let go at the inn, and they don't take up one of the roster's slots.
 *
 * The game remembers which adventurer is yours by id, in GameState.playerHeroId.
 */
import type { CreateCharacterAction } from '../core/actions'
import type { GameState } from '../core/gameState'
import { PLAYER_NAME_MAX_LENGTH, PLAYER_STAT_POINTS, PLAYER_STAT_START } from '../config/playerCharacter'
import { findAdventurer, newAdventurer, type Adventurer } from './adventurers'
import { isHeroLook } from './heroLook'
import { STAT_NAMES, statTotal, type Stats } from './stats'

// These numbers live in the config files (src/config/), so they're easy to change.
export { PLAYER_NAME_MAX_LENGTH, PLAYER_STAT_POINTS, PLAYER_STAT_START }

// ---------------------------------------------------------------------------
// Which hero is yours
// ---------------------------------------------------------------------------

/** Your own character on the roster, or undefined before you've made one. */
export const playerHero = (state: GameState): Adventurer | undefined => {
  return state.playerHeroId ? findAdventurer(state.adventurers, state.playerHeroId) : undefined
}

/** True when this adventurer is your own character. */
export const isPlayerHero = (state: GameState, adventurerId: string): boolean => {
  return state.playerHeroId !== null && state.playerHeroId === adventurerId
}

// ---------------------------------------------------------------------------
// The stats to spend
// ---------------------------------------------------------------------------

/** Every stat at the start (2), before any points are spent. The character maker starts from this. */
export const startingCharacterStats = (): Stats => {
  const stats = {} as Stats
  for (const name of STAT_NAMES) stats[name] = PLAYER_STAT_START
  return stats
}

/** How many of the points are still to spend: all of them at the start, 0 once they're all spent. */
export const pointsLeft = (stats: Stats): number => {
  return statTotal(startingCharacterStats()) + PLAYER_STAT_POINTS - statTotal(stats)
}

// ---------------------------------------------------------------------------
// Making the character
// ---------------------------------------------------------------------------

/**
 * Makes your character from the character maker's answers: a level 1 adventurer
 * with no gear, added to the roster and marked as yours.
 * Nothing changes if you already have a character, or the name, look or stats aren't allowed.
 */
export const createCharacter = (state: GameState, action: CreateCharacterAction): GameState => {
  const name = cleanName(action.name)
  const stats = spentStats(action.stats)
  if (state.playerHeroId !== null || !name || !stats || !isHeroLook(action.look)) return state

  const id = `a${state.nextAdventurerNumber}`
  const hero = newAdventurer(id, name, stats, action.look)
  return {
    ...state,
    adventurers: [...state.adventurers, hero],
    nextAdventurerNumber: state.nextAdventurerNumber + 1,
    playerHeroId: id,
  }
}

/** The name without spaces at either end, or null when it's empty, too long or not text at all. */
const cleanName = (name: unknown): string | null => {
  if (typeof name !== 'string') return null
  const trimmed = name.trim()
  return trimmed.length > 0 && trimmed.length <= PLAYER_NAME_MAX_LENGTH ? trimmed : null
}

/**
 * The six stats from the action, or null unless every one is a whole number
 * of at least the start and every point is spent (no more, no fewer).
 * Only the six stats are kept, so anything else the action sends is dropped.
 */
const spentStats = (sent: Record<string, unknown>): Stats | null => {
  const stats = {} as Stats
  for (const name of STAT_NAMES) {
    const value = sent?.[name]
    if (typeof value !== 'number' || !Number.isInteger(value) || value < PLAYER_STAT_START) return null
    stats[name] = value
  }
  return pointsLeft(stats) === 0 ? stats : null
}
