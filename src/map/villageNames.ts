/**
 * Village names, made up from a start and an end (like "Ash" + "ford") with
 * the seeded dice, so each new game gets its own names. The name parts are
 * in src/config/map.ts.
 */
import { VILLAGE_NAME_ENDS, VILLAGE_NAME_STARTS } from '../config/map'
import type { SeededDice } from '../core/random'

/** `count` different names. A name that came up already is rolled again, so the dice may be rolled more than twice per name. */
export const rollVillageNames = (dice: SeededDice, count: number): string[] => {
  const names: string[] = []
  while (names.length < count) {
    // Two rolls per try: one for the start, one for the end.
    const name = dice.pickFrom(VILLAGE_NAME_STARTS) + dice.pickFrom(VILLAGE_NAME_ENDS)
    if (!names.includes(name)) names.push(name)
  }
  return names
}
