/**
 * What one entry of the encyclopedia looks like, and the small bits of
 * wording that several kinds of entry share (a price, a list of spell names).
 */
import { SPELLS, type SpellId } from '../battle/spells'
import { formatCoins } from '../economy/coins'

/** One thing in the encyclopedia: its id (the screen uses it to find the picture), name and facts. */
export interface InfoEntry {
  id: string
  name: string
  facts: string[]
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
