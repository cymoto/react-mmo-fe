/**
 * Unique heroes in the battle playground (Info tab, see UniqueHeroAdder in HeroPickers.tsx, n):
 * add Noelani (or any unique hero in src/config/uniqueHeroes.ts) as an ally at a gear level you pick.
 *
 * She's made the same way a recruited Noelani is (newUniqueAdventurer: her name, stats and look from
 * the config, marked with her unique hero id), with her gear at the level picked. The playground then
 * builds her battle unit with the real rules (unitFromAdventurer), so her twin pistols, two shots a
 * turn, walking between shots, gunpowder and Dash all work exactly as in a real battle.
 * Plain functions, so they're easy to test.
 */
import { UNIQUE_HERO_IDS, UNIQUE_HEROES, type UniqueHeroId } from '../../../config/uniqueHeroes'
import type { Adventurer } from '../../../heroes/adventurers'
import { topUniqueGearLevel } from '../../../uniqueHeroes/uniqueGear'
import { newUniqueAdventurer } from '../../../uniqueHeroes/uniqueHeroes'
import type { Choice } from './heroDrafts'
import { clampWhole } from './playgroundSetup'

/** Every unique hero, by id and name, in the config's order. */
export const uniqueHeroChoices = (): Choice<UniqueHeroId>[] => {
  return UNIQUE_HERO_IDS.map((id) => ({ id, name: UNIQUE_HEROES[id].name }))
}

/** The highest gear level this unique hero's gear goes to (5 for Noelani). */
export const topPlaygroundGearLevel = (heroId: UniqueHeroId): number => {
  return topUniqueGearLevel(UNIQUE_HEROES[heroId])
}

/** The unique hero as a fresh level 1 adventurer from the config, with their gear at `gearLevel` (kept from 1 to the top). */
export const playgroundUniqueHero = (heroId: UniqueHeroId, gearLevel: number): Adventurer => {
  const level = clampWhole(gearLevel, 1, topPlaygroundGearLevel(heroId))
  return { ...newUniqueAdventurer(heroId), uniqueGearLevel: level }
}
