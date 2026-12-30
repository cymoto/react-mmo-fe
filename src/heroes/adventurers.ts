/**
 * Adventurers: the people you hire at the inn and later send on quests.
 * An adventurer is plain data, so it saves straight into the game state.
 *
 * Skills come in a later phase. For now skill points are only counted, ready for when skills exist.
 */
import type { SpellId } from '../battle/magic/spells'
import type { GameState } from '../core/gameState'
import type { DeityId } from './deities'
import type { EquippedGear } from '../gear/gear'
import type { Stats } from './stats'
import type { HeroLook } from './heroLook'
import type { ItemBag } from '../items/items'
import type { UniqueHeroId } from '../config/uniqueHeroes'

export interface Adventurer {
  /** A short unique id like "a7", used by actions to say which adventurer they mean. */
  id: string
  name: string
  level: number
  /** Experience earned toward the next level (it starts from 0 again after each level up). */
  experience: number
  /** Points to spend on skills, earned by levelling up (4 per level). */
  skillPoints: number
  /** Points to add to stats, earned on every 4th level or bought at the temple. */
  attributePoints: number
  stats: Stats
  /** The stats they were hired with. A respec at the temple puts stats back to these. */
  startingStats: Stats
  /** The weapon and armor they're wearing (item ids from gear.ts) and their amulet (see gear/amulets.ts), or null for an empty slot. */
  gear: EquippedGear
  /** The god they follow, or null if they haven't picked one yet. */
  deity: DeityId | null
  /** How many attribute points they've bought at the temple. Each one costs more than the last. */
  blessingsBought: number
  /** The spells and miracles they've learned at the temple (see spellbook.ts). */
  spells: SpellId[]
  /** How they look: face, skin, hair style and hair color (see heroLook.ts). Rolled once at the inn, never changed. */
  look: HeroLook
  /** The items they carry, like { potion: 3 } (see items/items.ts). Given in the Barracks, used in battle; no limit on how many. */
  items: ItemBag
  /**
   * Set only on a unique hero (like Noelani, see src/config/uniqueHeroes.ts): who they are.
   * Their own weapon and outfit come with it (see src/uniqueHeroes/uniqueGear.ts), so their
   * weapon and armor slots stay empty and can't be changed. Missing on everyone else.
   */
  uniqueHeroId?: UniqueHeroId
  /** A unique hero's gear level, 1 to 5. Missing until their first upgrade, which counts as level 1. */
  uniqueGearLevel?: number
}

/**
 * A fresh level 1 adventurer with these stats and this look: no experience,
 * no points, no gear, no deity, no spells and no items yet. The inn uses it for new recruits.
 */
export const newAdventurer = (id: string, name: string, stats: Stats, look: HeroLook): Adventurer => {
  return {
    id,
    name,
    level: 1,
    experience: 0,
    skillPoints: 0,
    attributePoints: 0,
    stats,
    // A respec puts stats back to these, so they start as the stats they were hired with.
    startingStats: stats,
    gear: { weapon: null, armor: null, amulet: null },
    deity: null,
    blessingsBought: 0,
    spells: [],
    look,
    items: {},
  }
}

/** Finds an adventurer by id in a list, or undefined if it isn't there. */
export const findAdventurer = (list: readonly Adventurer[], id: string): Adventurer | undefined => {
  return list.find((adventurer) => adventurer.id === id)
}

/** The list without the adventurer that has this id. */
export const withoutAdventurer = (list: readonly Adventurer[], id: string): Adventurer[] => {
  return list.filter((adventurer) => adventurer.id !== id)
}

/** The list with one adventurer swapped for a changed copy (matched by id). */
export const replaceAdventurer = (list: readonly Adventurer[], changed: Adventurer): Adventurer[] => {
  return list.map((adventurer) => (adventurer.id === changed.id ? changed : adventurer))
}

/**
 * The game with one adventurer on the roster swapped for a changed copy (matched by id).
 * Most rules end with this: work out the changed adventurer, then save them back.
 */
export const saveAdventurer = (state: GameState, changed: Adventurer): GameState => {
  return { ...state, adventurers: replaceAdventurer(state.adventurers, changed) }
}
