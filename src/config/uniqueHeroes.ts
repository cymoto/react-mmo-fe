/**
 * Unique heroes config (n, 2026-12-30): characters with their own look, gear and abilities, and
 * their own set quests with dialogue. Finishing a unique hero's quests recruits them for free.
 * They take no roster slot and can't be dismissed. They level up and spend points like any hero,
 * and their unique gear (which can't be swapped) upgrades with money.
 *
 * Everything about a unique hero lives here so more can be added later. The code that uses this
 * is in src/uniqueHeroes/ (rules) and src/ui/uniqueHeroes/ (screens). n's numbers are marked "n";
 * the rest are guesses for the plan's Open questions.
 */
import { priced } from './economy'
import type { Stats } from '../heroes/stats'
import type { HeroLook } from '../heroes/heroLook'

/** The ids of every unique hero. */
export type UniqueHeroId = 'noelani'

/** One level of a unique hero's gear: its price to reach this level, and what it gives. */
export interface UniqueGearLevel {
  /** The price in copper to upgrade to this level (level 1 is free: it's what they start with). */
  price: number
  /** Added to the hero's attack at this level. */
  attack: number
  /** Added to the hero's defense at this level. */
  defense: number
}

/** A unique hero's twin pistols: two shots a turn, at the same enemy or two different ones (n). */
export interface TwinPistols {
  name: string
  /** How far each shot reaches, in tiles (n: 5). */
  range: number
  /** Each shot's damage, as a multiple of the musket's (n: 1.5x). */
  musketDamageTimes: number
  /** Shots each turn (n: 2). She can move between and after them (n). */
  shotsPerTurn: number
  /** Gunpowder each shot uses (n: yes, they use gunpowder). */
  gunpowderPerShot: number
}

/** The Dash skill (n): straight up, down, left or right, through enemies and over lakes, never through mountains, onto a free tile. */
export interface DashSkill {
  name: string
  /** The most tiles it covers (n: 6). */
  maxTiles: number
  /** n: no limit on how often it's used, and it doesn't hurt the enemies she passes. She can still shoot after it. */
  usesPerTurn: number | null
}

export interface UniqueHeroConfig {
  id: UniqueHeroId
  name: string
  /** Her look, for the art scripts and the info text (n). */
  looks: string
  /**
   * The hero look her round portrait and any plain hero drawing use until her own sheet is drawn
   * (see heroes/heroLook.ts). Her own sprite sheet replaces the body in battle (see sprites/unitSprites.ts).
   */
  look: HeroLook
  /** Her starting stats (n: Agility 6, the rest around 3). */
  stats: Stats
  /** The unique weapon and outfit she always wears, named for the screens. */
  outfitName: string
  pistols: TwinPistols
  dash: DashSkill
  /** Gear levels 1 to 5 (n): rising prices, better attack or defense each level. */
  gearLevels: UniqueGearLevel[]
  /** The ids of her quests, in order (n: one for now; the chain length is configurable). Defined in src/uniqueHeroes/quests/. */
  questChain: string[]
}

export const UNIQUE_HEROES: Record<UniqueHeroId, UniqueHeroConfig> = {
  noelani: {
    id: 'noelani',
    name: 'Noelani',
    looks: 'An anime girl with long blue hair, a sleeveless red crop top and baggy white pants, dual wielding pistols (n).',
    // Long blue hair (n); the pale skin is a guess.
    look: { gender: 'female', skin: 'pale', hair: 'long', hairColor: 'blue' },
    stats: { strength: 3, intelligence: 3, agility: 6, wisdom: 3, faith: 3, toughness: 3 },
    outfitName: 'Noelani’s outfit',
    pistols: { name: 'Twin pistols', range: 5, musketDamageTimes: 1.5, shotsPerTurn: 2, gunpowderPerShot: 1 },
    dash: { name: 'Dash', maxTiles: 6, usesPerTurn: null },
    gearLevels: [
      { price: 0, attack: 0, defense: 0 },
      { price: priced(5_000), attack: 1, defense: 1 },
      { price: priced(15_000), attack: 2, defense: 2 },
      { price: priced(45_000), attack: 3, defense: 3 },
      { price: priced(135_000), attack: 4, defense: 4 },
    ],
    questChain: ['noelani-1'],
  },
}

/** Every unique hero's id, in the order the Quest board and screens show them. */
export const UNIQUE_HERO_IDS: UniqueHeroId[] = ['noelani']
