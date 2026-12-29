/**
 * Rolling recruits for the inn (inn.ts): each one a new level 1 adventurer with a
 * random name, random starting stats and a random look.
 *
 * Random rolls use seeded dice (see core/random.ts), so the same dice always roll
 * the same recruits. The order of the rolls matters for the same reason.
 */
import { RECRUITS_PER_REFRESH, STARTING_STAT_MAX, STARTING_STAT_MIN } from '../config/adventurers'
import type { SeededDice } from '../core/random'
import { newAdventurer, type Adventurer } from './adventurers'
import { rollHeroLook } from './heroLook'
import { RECRUIT_NAMES } from './names'
import { STAT_NAMES, type Stats } from './stats'

/**
 * Mixed into the game's seed to give heroes' looks their own dice. Looks came after names
 * and stats, so they roll on separate dice: that way every seed still gives the same names
 * and stats as before, and the game's seed moves on exactly as it used to. Any fixed number
 * works, but it must never change, or the inn would roll different looks from the same save.
 * ("^" is XOR: it flips some bits of the seed, giving a different but still fixed seed.)
 */
export const LOOK_SEED_MIX = 0x10c5

/**
 * Makes one new level 1 adventurer with a random name and random starting stats from `dice`,
 * then a random look from `lookDice` (see heroLook.ts).
 */
export const rollRecruit = (dice: SeededDice, id: string, lookDice: SeededDice): Adventurer => {
  // Roll the name first, then the stats. The order matters: seeded dice give the
  // same numbers in the same order, so swapping these would change every recruit.
  const name = dice.pickFrom(RECRUIT_NAMES)
  const stats = rollStartingStats(dice)
  const look = rollHeroLook(lookDice)
  return newAdventurer(id, name, stats, look)
}

/** Rolls each stat on its own, in STAT_NAMES order (strength first). */
const rollStartingStats = (dice: SeededDice): Stats => {
  const stats = {} as Stats
  for (const name of STAT_NAMES) {
    stats[name] = dice.rollBetween(STARTING_STAT_MIN, STARTING_STAT_MAX)
  }
  return stats
}

/** Rolls a full list of recruits, numbering their ids on from firstNumber ("a7", "a8", ...). */
export const rollRecruitList = (dice: SeededDice, lookDice: SeededDice, firstNumber: number): Adventurer[] => {
  const recruits: Adventurer[] = []
  for (let i = 0; i < RECRUITS_PER_REFRESH; i++) {
    recruits.push(rollRecruit(dice, adventurerId(firstNumber + i), lookDice))
  }
  return recruits
}

/** The id for the nth adventurer ever rolled, like "a7". */
const adventurerId = (number: number): string => {
  return `a${number}`
}
