/**
 * The player's people on deck in a boarding battle, as battle units:
 * - a sailor (the crew): fights only with a wooden club (n), like a troop with
 *   its own small loadout (SAILOR_LOADOUT in src/config/boarding.ts),
 * - a hero captain: the hero's own battle unit, at full HP, built the same way as
 *   on a quest (see party/adventurerUnit.ts),
 * - the naval playground's stand-in captain (the playground has no heroes to assign).
 * The riflemen are garrison riflemen (see garrison/troops.ts).
 *
 * Like troops, the sailor and the stand-in captain are made by dressing them up as
 * adventurers, so the armory's gear rules turn their gear into battle numbers.
 */
import { PLAYGROUND_CAPTAIN_LOADOUT, SAILOR_LOADOUT } from '../../config/boarding'
import { heroMaxHp, type GearId } from '../../gear/gear'
import type { Adventurer } from '../../heroes/adventurers'
import { DEFAULT_HERO_LOOK } from '../../heroes/heroLook'
import { maxHp, type Stats } from '../../heroes/stats'
import type { Tile } from '../grid'
import { unitFromAdventurer } from '../party/adventurerUnit'
import type { BattleUnit, Outfit } from '../units'

/** Where a unit stands until the boarding battle puts it on the deck. */
const OFF_DECK: Tile = { x: 0, y: 0 }

/** The level the sailor and the stand-in captain count as for their HP (they have no levels of their own). */
const STAND_IN_LEVEL = 1

/** A sailor of the player's crew ("sailor-2" is "Sailor 2"), with a wooden club, at full HP. */
export function sailorUnit(id: string, tile: Tile): BattleUnit {
  const name = `${SAILOR_LOADOUT.name} ${numberOf(id)}`.trim()
  // The jerkin is only a picture: as far as the rules go a sailor wears no armor.
  const gear = { weapon: SAILOR_LOADOUT.weapon, armor: null }
  return standInUnit(standIn(id, name, SAILOR_LOADOUT.stats, gear), tile, 'sailor', { armor: SAILOR_LOADOUT.outfitArmor, weapon: SAILOR_LOADOUT.weapon })
}

/** A hero as their ship's captain: their own battle unit at their full HP. It stands off the deck until the battle places it. */
export function heroCaptainUnit(hero: Adventurer): BattleUnit {
  return unitFromAdventurer(hero, heroMaxHp(hero), {}, OFF_DECK)
}

/** The naval playground's stand-in captain (chain mail and a short sword), with this id. */
export function playgroundCaptainUnit(id: string): BattleUnit {
  const { name, stats, weapon, armor } = PLAYGROUND_CAPTAIN_LOADOUT
  return standInUnit(standIn(id, name, stats, { weapon, armor }), OFF_DECK, 'captain', { armor, weapon })
}

/** The number at the end of an id ("sailor-2" -> "2"), or "" when it has none. */
function numberOf(id: string): string {
  return /-(\d+)$/.exec(id)?.[1] ?? ''
}

/**
 * Someone dressed up as an adventurer, so the adventurers' gear rules can be reused as they are.
 * They never join the roster: only their name, stats and gear matter.
 */
function standIn(id: string, name: string, stats: Stats, gear: { weapon: GearId | null; armor: GearId | null }): Adventurer {
  return {
    id,
    name,
    level: STAND_IN_LEVEL,
    experience: 0,
    skillPoints: 0,
    attributePoints: 0,
    stats: { ...stats },
    startingStats: { ...stats },
    gear,
    deity: null,
    blessingsBought: 0,
    spells: [],
    // Only heroes are drawn with a look; standInUnit drops it again.
    look: DEFAULT_HERO_LOOK,
    // They carry no items (the playground's stand-in captain included: the playground gets no potions).
    items: {},
  }
}

/** The stand-in's battle unit at full HP, with its own kind and outfit picture, and no hero look (so it's drawn in its outfit). */
function standInUnit(adventurer: Adventurer, tile: Tile, kind: string, outfit: Outfit): BattleUnit {
  // "look: _noLook" takes the look out; the rest of the unit is kept as `unit`.
  const { look: _noLook, ...unit } = unitFromAdventurer(adventurer, maxHp(adventurer.stats, STAND_IN_LEVEL), {}, tile)
  return { ...unit, kind, outfit, weakSchools: undefined }
}
