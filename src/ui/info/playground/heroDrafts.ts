/**
 * The battle playground's heroes (Info tab, see HeroPickers.tsx): the "make a
 * hero" draft (weapon, armor, one level for every stat, spells), the made-up
 * hero built from it, the hero list in the setup, and the drop-down choices.
 * Plain functions, so they're easy to test.
 */
import { heroesOf, type PlaygroundSetup } from '../../../battle/setup/playground'
import { SPELL_IDS, SPELLS, type SpellId } from '../../../battle/magic/spells'
import { ARMOR } from '../../../config/armor'
import { MAX_PARTY } from '../../../config/quests'
import { WEAPONS } from '../../../config/weapons'
import { SeededDice } from '../../../core/random'
import { gearInfo, type GearId } from '../../../gear/gear'
import { newAdventurer, type Adventurer } from '../../../heroes/adventurers'
import { rollHeroLook } from '../../../heroes/heroLook'
import { STAT_NAMES, type Stats } from '../../../heroes/stats'
import { uniqueGearLevelOf, uniqueHeroOf, uniqueWeaponName } from '../../../uniqueHeroes/uniqueGear'
import { clampWhole } from './playgroundSetup'

/** The most heroes the form allows (as many as a full quest party, MAX_PARTY). */
export const MAX_PLAYGROUND_HEROES = MAX_PARTY
/** The highest stat level a made-up hero can have (every stat is set to it). A guess: 10 is plenty for every item's needs. */
export const MAX_HERO_STAT = 10


/** What the "make a hero" part of the form has picked: their weapon and armor (or none), one level for every stat, and their spells. */
export interface HeroDraft {
  weapon: GearId | null
  armor: GearId | null
  /** Every one of the hero's six stats is set to this. */
  statLevel: number
  spells: SpellId[]
}

/** What "make a hero" starts with: a short sword, leather armor and 4 in every stat (a guess at a fair middle). */
export const defaultHeroDraft = (): HeroDraft => {
  return { weapon: 'short-sword', armor: 'leather-armor', statLevel: 4, spells: [] }
}

/**
 * A made-up level 1 hero from the draft, numbered after the heroes already picked
 * ("hero-1", "Hero 1"). It's an ordinary adventurer, so the battle builds it with
 * the real rules (unitFromAdventurer). The gear's stat needs aren't checked: it's a playground.
 * Its look is rolled from dice seeded with its number, so Hero 1 always looks the same.
 */
export const madeUpHero = (draft: HeroDraft, picked: readonly Adventurer[]): Adventurer => {
  const number = nextHeroNumber(picked)
  const look = rollHeroLook(new SeededDice(number))
  const hero = newAdventurer(`hero-${number}`, `Hero ${number}`, statsAll(clampWhole(draft.statLevel, 1, MAX_HERO_STAT)), look)
  return { ...hero, gear: { weapon: draft.weapon, armor: draft.armor }, spells: [...draft.spells] }
}

/** One more than the highest "hero-N" picked so far, so no two made-up heroes ever share an id. */
const nextHeroNumber = (picked: readonly Adventurer[]): number => {
  const numbers = picked.map((hero) => /^hero-(\d+)$/.exec(hero.id)).map((match) => (match ? Number(match[1]) : 0))
  return Math.max(0, ...numbers) + 1
}

/** Six stats, every one at `level`. */
const statsAll = (level: number): Stats => {
  const stats = {} as Stats
  for (const name of STAT_NAMES) stats[name] = level
  return stats
}

/** The draft with this spell taken out if it was in, or put in if it wasn't. */
export const withSpellToggled = (draft: HeroDraft, spell: SpellId): HeroDraft => {
  const spells = draft.spells.includes(spell) ? draft.spells.filter((one) => one !== spell) : [...draft.spells, spell]
  return { ...draft, spells }
}

/** The setup with this hero added at the end (unless the list is full or that hero is already in it). */
export const withHeroAdded = (setup: PlaygroundSetup, hero: Adventurer): PlaygroundSetup => {
  const heroes = heroesOf(setup)
  if (heroes.length >= MAX_PLAYGROUND_HEROES) return setup
  if (heroes.some((picked) => picked.id === hero.id)) return setup
  return { ...setup, heroes: [...heroes, hero] }
}

/** The setup without the hero at this place in the list (0 is the first). */
export const withHeroRemoved = (setup: PlaygroundSetup, index: number): PlaygroundSetup => {
  return { ...setup, heroes: heroesOf(setup).filter((_, at) => at !== index) }
}

/**
 * A picked hero for the list: their name and weapon, like "Hero 1 (Musket)", or just the name with no weapon.
 * A unique hero shows their own weapon and gear level instead, like "Noelani (Twin pistols, gear level 2)"
 * or "Vairess (Fae gauntlets, gear level 1)" or "Penelope (Spiked club, gear level 1)".
 */
export const heroLabel = (hero: Adventurer): string => {
  const unique = uniqueHeroOf(hero)
  if (unique) return `${hero.name} (${uniqueWeaponName(unique)}, gear level ${uniqueGearLevelOf(hero)})`
  return hero.gear.weapon ? `${hero.name} (${gearInfo(hero.gear.weapon).name})` : hero.name
}

/** A thing to pick in a drop-down: its id and the name shown. */
export interface Choice<Id extends string = string> {
  id: Id
  name: string
}

/** Every weapon, by id and name, in the armory's order. */
export const weaponChoices = (): Choice<GearId>[] => {
  return (Object.keys(WEAPONS) as GearId[]).map((id) => ({ id, name: gearInfo(id).name }))
}

/** Every armor and robe, by id and name, in the armory's order. */
export const armorChoices = (): Choice<GearId>[] => {
  return (Object.keys(ARMOR) as GearId[]).map((id) => ({ id, name: gearInfo(id).name }))
}

/** Every spell and miracle, by id and name, in the shops' order. */
export const spellChoices = (): Choice<SpellId>[] => {
  return SPELL_IDS.map((id) => ({ id, name: SPELLS[id].name }))
}
