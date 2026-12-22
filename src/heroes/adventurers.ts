/**
 * Adventurers: the people you hire at the inn and later send on quests.
 * An adventurer is plain data, so it saves straight into the game state.
 *
 * Skills come in a later phase. For now skill points are only counted, ready for when skills exist.
 */
import type { SpellId } from '../battle/spells'
import type { DeityId } from './deities'
import type { EquippedGear } from '../gear/gear'
import type { Stats } from './stats'

export interface Adventurer {
  /** A short unique id like "a7", used by actions to say which adventurer they mean. */
  id: string
  name: string
  level: number
  /** Experience earned toward the next level (it starts from 0 again after each level up). */
  experience: number
  /** Points to spend on skills, earned by levelling up (4 per level). */
  skillPoints: number
  /** Points to add to stats, earned on every 4th level or bought at the temple. */
  attributePoints: number
  stats: Stats
  /** The stats they were hired with. A respec at the temple puts stats back to these. */
  startingStats: Stats
  /** The weapon and armor they're wearing (item ids from gear.ts), or null for an empty slot. */
  gear: EquippedGear
  /** The god they follow, or null if they haven't picked one yet. */
  deity: DeityId | null
  /** How many attribute points they've bought at the temple. Each one costs more than the last. */
  blessingsBought: number
  /** The spells and miracles they've learned at the temple (see spellbook.ts). */
  spells: SpellId[]
}

/** Finds an adventurer by id in a list, or undefined if it isn't there. */
export function findAdventurer(list: readonly Adventurer[], id: string): Adventurer | undefined {
  return list.find((adventurer) => adventurer.id === id)
}

/** The list without the adventurer that has this id. */
export function withoutAdventurer(list: readonly Adventurer[], id: string): Adventurer[] {
  return list.filter((adventurer) => adventurer.id !== id)
}

/** The list with one adventurer swapped for a changed copy (matched by id). */
export function replaceAdventurer(list: readonly Adventurer[], changed: Adventurer): Adventurer[] {
  return list.map((adventurer) => (adventurer.id === changed.id ? changed : adventurer))
}
