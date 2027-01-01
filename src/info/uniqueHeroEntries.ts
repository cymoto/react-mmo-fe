/**
 * Encyclopedia entries for the unique heroes (Noelani, Vairess, Penelope...): how each one
 * joins, their starting stats and HP, their own gear and its upgrades, and their kit in plain
 * words. Built from src/config/uniqueHeroes.ts and the quest files in
 * src/uniqueHeroes/quests/data/, so a new unique hero shows up here by itself.
 */
import { UNIQUE_HERO_IDS, UNIQUE_HEROES, type UniqueHeroId } from '../config/uniqueHeroes'
import { formatMoney } from '../economy/money'
import { heroMaxHp } from '../gear/wornGear'
import { STAT_INFO, STAT_NAMES } from '../heroes/stats'
import { questChainOf } from '../uniqueHeroes/quests/questBook'
import { uniqueWeaponName } from '../uniqueHeroes/uniqueGear'
import { newUniqueAdventurer } from '../uniqueHeroes/uniqueHeroes'
import { capitalize, type InfoEntry } from './infoEntry'
import { abilityLines } from './uniqueHeroKit'

/** The line under the section's heading. */
export const UNIQUE_HEROES_INTRO =
  'Heroes with their own look, gear and abilities. Each one offers their own set quests on the Quest board, one at a time; win the last and they join you for free. They take no roster slot, can’t be dismissed, and level up like anyone else.'

/** The id of a unique hero's entry, like "unique-noelani". */
export const uniqueHeroEntryId = (heroId: UniqueHeroId): string => {
  return `unique-${heroId}`
}

/** Every unique hero, in the config's order. */
export const uniqueHeroEntries = (): InfoEntry[] => {
  return UNIQUE_HERO_IDS.map(uniqueHeroEntry)
}

/** One unique hero: how they join, their stats, their gear, then their kit. */
export const uniqueHeroEntry = (heroId: UniqueHeroId): InfoEntry => {
  return {
    id: uniqueHeroEntryId(heroId),
    name: UNIQUE_HEROES[heroId].name,
    facts: [joinFact(heroId), statsFact(heroId), gearFact(heroId), upgradeFact(heroId), ...abilityLines(heroId)],
  }
}

/** "Joins after their quest: The blue-haired gunslinger" (or their quests, in order, for a longer chain). */
const joinFact = (heroId: UniqueHeroId): string => {
  const names = questChainOf(heroId).map((quest) => capitalize(quest.name))
  if (names.length === 0) return 'Has no quests yet, so can’t join'
  const quests = names.length === 1 ? 'their quest' : `their ${names.length} quests, in order`
  return `Joins after ${quests}: ${names.join(', ')}`
}

/** "At level 1: STR 3 · INT 3 · AGI 6 · WIS 3 · FAI 3 · TOU 3 · HP 22". */
const statsFact = (heroId: UniqueHeroId): string => {
  const hero = newUniqueAdventurer(heroId)
  const stats = STAT_NAMES.map((stat) => `${STAT_INFO[stat].short} ${hero.stats[stat]}`)
  return `At level 1: ${[...stats, `HP ${heroMaxHp(hero)}`].join(' · ')}`
}

/** "Own gear, locked in place: Twin pistols and Noelani’s outfit". */
const gearFact = (heroId: UniqueHeroId): string => {
  const hero = UNIQUE_HEROES[heroId]
  return `Own gear, which can’t be swapped: ${uniqueWeaponName(hero)} and ${hero.outfitName}`
}

/** "Upgrade both at the Barracks, up to level 5 (+4 attack, +4 defense): 2 bronze 50 copper, ..." */
const upgradeFact = (heroId: UniqueHeroId): string => {
  const levels = UNIQUE_HEROES[heroId].gearLevels
  const top = levels[levels.length - 1]
  const prices = levels.slice(1).map((level) => formatMoney(level.price))
  return `Upgrade both together in the Barracks, up to level ${levels.length} (+${top.attack} attack, +${top.defense} defense): ${prices.join(', ')}`
}
