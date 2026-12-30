/**
 * Actions for a unique hero's own gear (see src/uniqueHeroes/uniqueGear.ts), which can't be
 * swapped, only upgraded with money.
 */

/** Pay for the next level of a unique hero's gear (their weapon and outfit together). */
export interface UpgradeUniqueGearAction {
  type: 'upgradeUniqueGear'
  /** The unique hero's adventurer id. */
  adventurer: string
  player: string
}
