/**
 * Unique gear: the weapon and outfit a unique hero (like Noelani) always wears.
 *
 * A unique hero's gear isn't in the armory's catalog (src/gear/gearCatalog.ts), so it can
 * never be bought, sold, put in the stash or swapped for anything else. Their weapon and armor
 * slots stay empty in the save; the gear comes with *who they are* (adventurer.uniqueHeroId).
 *
 * What it does is read from the unique heroes config (src/config/uniqueHeroes.ts). Each hero's
 * weapon is part of their kit, and a kit has one of these:
 * - twin pistols (Noelani): hit as hard as a musket times `musketDamageTimes` (n: 1.5x), reach
 *   `range` tiles and use gunpowder.
 * - fists (Vairess's Fae gauntlets): add `attackBonus` (n: +6) to the stat they hit with
 *   (`attackStat`, n: Agility), reach the next tile (she lunges there first, see
 *   combat/lunge.ts) and use no ammo.
 * - a spiked club (Penelope's): adds `attackBonus` (n: +14) to Strength, reaches the next tile,
 *   uses no ammo, can't parry, and heals her `healShare` (n: 10%) of every hit (see combat/clubHeal.ts).
 * - The gear has levels 1 to 5 (`gearLevels`). Each level adds attack and defense; the
 *   numbers in the config are the totals at that level, not added on top of the last one.
 *
 * The worn gear rules (src/gear/wornGear.ts) add these numbers to the hero's attack, defense and
 * weapon rules, so their battle unit gets them like any other hero's gear. Upgrading costs money
 * (see uniqueGearUpgrade.ts).
 */
import { UNIQUE_HEROES, type UniqueGearLevel, type UniqueHeroConfig } from '../config/uniqueHeroes'
import { WEAPONS } from '../config/weapons'
import type { Adventurer } from '../heroes/adventurers'
import type { WeaponRules } from '../gear/gear'
import type { StatName } from '../heroes/stats'

/** The unique hero this adventurer is (their config), or null for an ordinary adventurer. */
export const uniqueHeroOf = (adventurer: Pick<Adventurer, 'uniqueHeroId'>): UniqueHeroConfig | null => {
  const id = adventurer.uniqueHeroId
  // Object.hasOwn so a made-up id like "toString" from an old save doesn't find a built-in function.
  return id && Object.hasOwn(UNIQUE_HEROES, id) ? UNIQUE_HEROES[id] : null
}

/** True if the adventurer wears unique gear (so their weapon and armor can't be changed). */
export const hasUniqueGear = (adventurer: Pick<Adventurer, 'uniqueHeroId'>): boolean => {
  return uniqueHeroOf(adventurer) !== null
}

/** The highest level a unique hero's gear goes to: one per line of their gearLevels (5 for Noelani). */
export const topUniqueGearLevel = (hero: UniqueHeroConfig): number => {
  return hero.gearLevels.length
}

/**
 * The level of the adventurer's unique gear, 1 to the top level. A hero who has never
 * upgraded has no level saved yet, so that counts as level 1 (what they start with).
 */
export const uniqueGearLevelOf = (adventurer: Adventurer): number => {
  const hero = uniqueHeroOf(adventurer)
  if (!hero) return 1
  const saved = adventurer.uniqueGearLevel ?? 1
  return Math.min(Math.max(1, saved), topUniqueGearLevel(hero))
}

/** The config line for the gear level the adventurer has reached (levels count from 1, the list from 0). */
const currentLevel = (hero: UniqueHeroConfig, adventurer: Adventurer): UniqueGearLevel => {
  return hero.gearLevels[uniqueGearLevelOf(adventurer) - 1]
}

/** The twin pistols' own attack: the musket's attack times musketDamageTimes, rounded (6 x 1.5 = 9). 0 for a hero without pistols. */
export const twinPistolsAttack = (hero: UniqueHeroConfig): number => {
  return hero.pistols ? Math.round(WEAPONS.musket.bonus.attack * hero.pistols.musketDamageTimes) : 0
}

/** The unique weapon's own attack at level 1, whichever kind it is: the pistols' (9), the fists' bonus (+6) or the club's (+14). */
export const uniqueWeaponAttack = (hero: UniqueHeroConfig): number => {
  if (hero.fists) return hero.fists.attackBonus
  if (hero.club) return hero.club.attackBonus
  return twinPistolsAttack(hero)
}

/** What the unique weapon adds to attack: its own attack plus the gear level's. 0 for anyone else. */
export const uniqueGearAttack = (adventurer: Adventurer): number => {
  const hero = uniqueHeroOf(adventurer)
  return hero ? uniqueWeaponAttack(hero) + currentLevel(hero, adventurer).attack : 0
}

/** The stat the unique weapon hits with: the fists' (n: Agility for Vairess) or the club's (n: Strength), or null to use the usual one (Strength). */
export const uniqueAttackStat = (adventurer: Adventurer): StatName | null => {
  const hero = uniqueHeroOf(adventurer)
  return hero?.fists?.attackStat ?? hero?.club?.attackStat ?? null
}

/** A unique hero's HP is the usual formula times their `hpTimes` (1 if left out), rounded; anyone else's stays as it is. */
export const withUniqueHpTimes = (adventurer: Adventurer, hp: number): number => {
  const times = uniqueHeroOf(adventurer)?.hpTimes ?? 1
  return Math.max(1, Math.round(hp * times))
}

/** What the unique outfit adds to defense at the gear's level. 0 for anyone else. */
export const uniqueGearDefense = (adventurer: Adventurer): number => {
  const hero = uniqueHeroOf(adventurer)
  return hero ? currentLevel(hero, adventurer).defense : 0
}

/**
 * The battle rules the unique weapon brings (how far it reaches and what each shot uses up),
 * or null for an ordinary adventurer. Only the rules that differ from bare hands are listed;
 * weaponRules in wornGear.ts fills in the rest. (Two shots a turn and Dash are battle rules,
 * found from the battle unit's uniqueHeroId.)
 */
export const uniqueWeaponRules = (adventurer: Adventurer): Pick<WeaponRules, 'range' | 'minRange' | 'ammo'> | null => {
  const hero = uniqueHeroOf(adventurer)
  if (!hero) return null
  const { pistols } = hero
  // Fists, a club (or a hero with no weapon in their kit) hit the next tile and use nothing up.
  if (!pistols) return { range: 1, minRange: 1, ammo: null }
  return { range: pistols.range, minRange: 1, ammo: { kind: 'gunpowder', perAttack: pistols.gunpowderPerShot } }
}

/** The unique weapon's name, whichever kind it is: "Twin pistols", "Fae gauntlets" or "Spiked club" (the outfit's name for a kit with none). */
export const uniqueWeaponName = (hero: UniqueHeroConfig): string => {
  return hero.pistols?.name ?? hero.fists?.name ?? hero.club?.name ?? hero.outfitName
}

/** The next upgrade: the level it reaches and its price in copper. */
export interface UniqueGearUpgrade {
  level: number
  price: number
}

/** The next gear upgrade the adventurer can buy, or null at the top level (or for an ordinary adventurer). */
export const nextUniqueGearUpgrade = (adventurer: Adventurer): UniqueGearUpgrade | null => {
  const hero = uniqueHeroOf(adventurer)
  if (!hero) return null
  const level = uniqueGearLevelOf(adventurer) + 1
  if (level > topUniqueGearLevel(hero)) return null
  return { level, price: hero.gearLevels[level - 1].price }
}

/** One unique item as the screens show it: its name with its level, and what it does. */
export interface UniqueGearLine {
  name: string
  detail: string
}

/**
 * The unique hero's weapon and outfit as the Barracks and hero cards show them, like
 * "Twin pistols (level 2)" and "Attack +10, range 5, 2 shots a turn, uses gunpowder", or
 * "Fae gauntlets (level 2)" and "Attack +8 (with Agility), lunges up to 3 tiles, then punches", or
 * "Spiked club (level 2)" and "Attack +16 (with Strength), heals her 10% of the damage it deals, can't parry".
 * Null for an ordinary adventurer.
 */
export const uniqueGearLines = (adventurer: Adventurer): { weapon: UniqueGearLine; armor: UniqueGearLine } | null => {
  const hero = uniqueHeroOf(adventurer)
  if (!hero) return null
  const level = `(level ${uniqueGearLevelOf(adventurer)})`
  return {
    weapon: weaponLine(hero, adventurer, level),
    armor: { name: `${hero.outfitName} ${level}`, detail: `Defense +${uniqueGearDefense(adventurer)}` },
  }
}

/** The weapon's line, for whichever kind of weapon the hero's kit has (pistols, fists or a club). */
const weaponLine = (hero: UniqueHeroConfig, adventurer: Adventurer, level: string): UniqueGearLine => {
  const attack = `Attack +${uniqueGearAttack(adventurer)}`
  const { pistols, fists, club } = hero
  if (pistols) return { name: `${pistols.name} ${level}`, detail: `${attack}, range ${pistols.range}, ${pistols.shotsPerTurn} shots a turn, uses gunpowder` }
  if (fists) return { name: `${fists.name} ${level}`, detail: `${attack} (with ${capitalized(fists.attackStat)}), lunges up to ${fists.lungeTiles} tiles, then punches` }
  if (club) return { name: `${club.name} ${level}`, detail: `${attack} (with ${capitalized(club.attackStat)}), heals her ${percent(club.healShare)} of the damage it deals, can’t parry` }
  return { name: `${hero.outfitName} ${level}`, detail: attack }
}

/** A share as a whole percent, like 0.1 -> "10%". */
const percent = (share: number): string => {
  return `${Math.round(share * 100)}%`
}

/** A stat's name with a capital first letter, like "Agility". */
const capitalized = (stat: StatName): string => {
  return stat.charAt(0).toUpperCase() + stat.slice(1)
}
