/**
 * What one entry of the encyclopedia looks like, and the small bits of
 * wording that several kinds of entry share (a price, a list of spell names).
 */
import { SPELLS, type SpellId } from '../battle/magic/spells'
import { formatCoins } from '../economy/coins'

/** One thing in the encyclopedia: its id (the screen uses it to find the picture), name and facts. */
export interface InfoEntry {
  id: string
  name: string
  facts: string[]
  /** A picture name of its own, for entries whose picture isn't found by id (a quest event's, like "wolves"). */
  picture?: string
}

/** A group of entries under one small heading, like the skeleton events. */
export interface InfoGroup {
  id: string
  title: string
  /** A line under the group's heading, or left out. */
  intro?: string
  entries: InfoEntry[]
}

/** "Price: 1 silver". */
export function priceFact(copper: number): string {
  return `Price: ${formatCoins(copper)}`
}

/** Spells and miracles by name, like "Heal, Barrier". */
export function spellNames(spells: readonly SpellId[]): string {
  return spells.map((spell) => SPELLS[spell].name).join(', ')
}

/** The text with its first letter made a capital, like "adds 3 attack" to "Adds 3 attack". */
export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}
