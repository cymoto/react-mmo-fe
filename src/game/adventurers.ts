/**
 * Adventurers: the people you hire at the inn and later send on quests.
 * An adventurer is plain data, so it saves straight into the game state.
 *
 * Deities, spells, miracles, skills, gear and items come in later phases.
 * For now skill points are only counted, ready for when skills exist.
 */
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
  /** Points to add to stats, earned on every 4th level. */
  attributePoints: number
  stats: Stats
}

/** Finds an adventurer by id in a list, or undefined if it isn't there. */
export function findAdventurer(list: readonly Adventurer[], id: string): Adventurer | undefined {
  return list.find((adventurer) => adventurer.id === id)
}

/** The list without the adventurer that has this id. */
export function withoutAdventurer(list: readonly Adventurer[], id: string): Adventurer[] {
  return list.filter((adventurer) => adventurer.id !== id)
}
