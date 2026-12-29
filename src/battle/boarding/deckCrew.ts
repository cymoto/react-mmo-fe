/**
 * The player's people on deck in a boarding battle, as battle units:
 * - a sailor (the crew): fights only with a wooden club (n), like a troop with
 *   its own small loadout (SAILOR_LOADOUT in src/config/boarding.ts),
 * - a hero captain: the hero's own battle unit, at full HP, built the same way as
 *   on a quest (see party/adventurerUnit.ts),
 * - the default captain: a naval officer who captains a ship with no hero assigned (and every
 *   ship in the naval playground, which has no heroes). He's weaker than a hero and fights
 *   with a sword and a pistol, both each turn, like the Pirate Captain: on your turn they're two
 *   actions, Shoot and Attack (see captainTurn.ts).
 * - a navy rifleman: a garrison rifleman (see garrison/troops.ts), the same numbers and id,
 *   but in the navy's own kind, so he's drawn from a sheet of his own.
 *
 * Every deck crewman, on both sides, has a whole sprite sheet of his own (n: "custom pixel art
 * for navy rifleman and crew"): your riflemen and sailors in the default captain's white and blue,
 * the pirates' riflemen and deckhands in rougher clothes like the Pirate Captain's (see hasDeckSheet).
 *
 * Like troops, the sailor and the default captain are made by dressing them up as
 * adventurers, so the armory's gear rules turn their gear into battle numbers.
 */
import { DEFAULT_CAPTAIN, PISTOL_RANGE, SAILOR_LOADOUT } from '../../config/boarding'
import { heroMaxHp, type GearId } from '../../gear/gear'
import { troopId, troopUnit } from '../garrison/troops'
import type { Adventurer } from '../../heroes/adventurers'
import { DEFAULT_HERO_LOOK } from '../../heroes/heroLook'
import { maxHp, type Stats } from '../../heroes/stats'
import type { Tile } from '../grid'
import { unitFromAdventurer } from '../party/adventurerUnit'
import type { BattleUnit, Outfit } from '../units'

/** Where a unit stands until the boarding battle puts it on the deck. */
const OFF_DECK: Tile = { x: 0, y: 0 }

/** The level the sailor and the default captain count as for their HP (they have no levels of their own). */
const STAND_IN_LEVEL = 1

// ---------------------------------------------------------------------------
// Unit kinds on deck, and their sprite sheets
// ---------------------------------------------------------------------------

/** The kind of the player's riflemen on deck (sheet enemies/navy_rifleman.png, drawn by scripts/sprites/enemies/navy-rifleman.mjs). */
export const NAVY_RIFLEMAN_KIND = 'navy_rifleman'

/** The kind of the player's sailors on deck (sheet enemies/navy_sailor.png, drawn by scripts/sprites/enemies/navy-sailor.mjs). */
export const NAVY_SAILOR_KIND = 'navy_sailor'

/**
 * The enemy kinds the pirates fight as (src/config/enemies.ts). Each has a sheet of its own too
 * (enemies/<kind>.png, drawn by scripts/sprites/enemies/pirate-*.mjs).
 */
export const PIRATE_KINDS = { captain: 'pirate_captain', rifleman: 'pirate_rifleman', crew: 'pirate_deckhand' } as const

/**
 * The default captain's unit kind. He has a whole sprite sheet of his own, like the Pirate Captain
 * (public/art/sprites/enemies/navy_captain.png, drawn by scripts/sprites/enemies/navy-captain.mjs).
 */
export const DEFAULT_CAPTAIN_KIND = 'navy_captain'

/**
 * The deck people drawn from one whole sheet of their own even though they're people with an
 * outfit (or on the player's side), which would otherwise be drawn from the hero layers.
 * (The Pirate Captain has no outfit, so like every monster he gets his own sheet anyway.)
 */
const DECK_SHEET_KINDS: readonly string[] = [DEFAULT_CAPTAIN_KIND, NAVY_RIFLEMAN_KIND, NAVY_SAILOR_KIND, PIRATE_KINDS.rifleman, PIRATE_KINDS.crew]

/** True for someone on deck with a sprite sheet of their own: the default captain, and the riflemen and crew of both sides. */
export const hasDeckSheet = (unit: BattleUnit): boolean => {
  return DECK_SHEET_KINDS.includes(unit.kind)
}

// ---------------------------------------------------------------------------
// The player's men
// ---------------------------------------------------------------------------

/** A sailor of the player's crew ("sailor-2" is "Sailor 2"), with a wooden club, at full HP. */
export const sailorUnit = (id: string, tile: Tile): BattleUnit => {
  const name = `${SAILOR_LOADOUT.name} ${numberOf(id)}`.trim()
  // The vest is only a picture: as far as the rules go a sailor wears no armor.
  const gear = { weapon: SAILOR_LOADOUT.weapon, armor: null }
  return standInUnit(standIn(id, name, SAILOR_LOADOUT.stats, gear), tile, NAVY_SAILOR_KIND, { armor: SAILOR_LOADOUT.outfitArmor, weapon: SAILOR_LOADOUT.weapon })
}

/**
 * The `number`th rifleman of the player's ship: a garrison rifleman (level 1, with a musket, id
 * "troop-rifleman-<number>", so the popup describes him as one), in the navy's own kind.
 */
export const navyRiflemanUnit = (number: number, tile: Tile): BattleUnit => {
  return { ...troopUnit('rifleman', 1, troopId('rifleman', number), tile), kind: NAVY_RIFLEMAN_KIND }
}

/** A hero as their ship's captain: their own battle unit at their full HP. It stands off the deck until the battle places it. */
export const heroCaptainUnit = (hero: Adventurer): BattleUnit => {
  return unitFromAdventurer(hero, heroMaxHp(hero), {}, OFF_DECK)
}

/** The id of the default captain of this ship ("s1" -> "default-captain-s1"), so each ship's is different. */
export const defaultCaptainId = (shipId: string): string => {
  return `default-captain-${shipId}`
}

/**
 * The default captain of the ship with this id: a ship with no hero assigned sails with him
 * (see DEFAULT_CAPTAIN in src/config/boarding.ts). A sword in hand, and the pistol-and-sword
 * ability, so each turn he can fire his pistol (Shoot) and swing his sword (Attack), see captainTurn.ts.
 * He stands off the deck until the battle places him.
 */
export const defaultCaptainUnit = (shipId: string): BattleUnit => {
  return officerUnit(defaultCaptainId(shipId))
}

/** True for the default captain (not a hero): if he falls, nothing is lost. */
export const isDefaultCaptain = (unit: BattleUnit): boolean => {
  return unit.kind === DEFAULT_CAPTAIN_KIND
}

/** The naval playground's captain, with this id: every playground ship sails with the default captain. */
export const playgroundCaptainUnit = (id: string): BattleUnit => {
  return officerUnit(id)
}

/** The default captain's battle unit with this id. */
const officerUnit = (id: string): BattleUnit => {
  const { name, stats, weapon, pistolAttack } = DEFAULT_CAPTAIN
  const unit = standInUnit(standIn(id, name, stats, { weapon, armor: null }), OFF_DECK, DEFAULT_CAPTAIN_KIND, { armor: null, weapon })
  return { ...unit, ability: { kind: 'pistolAndSword', pistolRange: PISTOL_RANGE, pistolAttack } }
}

/** The number at the end of an id ("sailor-2" -> "2"), or "" when it has none. */
const numberOf = (id: string): string => {
  return /-(\d+)$/.exec(id)?.[1] ?? ''
}

/**
 * Someone dressed up as an adventurer, so the adventurers' gear rules can be reused as they are.
 * They never join the roster: only their name, stats and gear matter.
 */
const standIn = (id: string, name: string, stats: Stats, gear: { weapon: GearId | null; armor: GearId | null }): Adventurer => {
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
    // They carry no items (the default captain included: he brings no potions).
    items: {},
  }
}

/** The stand-in's battle unit at full HP, with its own kind and outfit picture, and no hero look (so it's drawn in its outfit). */
const standInUnit = (adventurer: Adventurer, tile: Tile, kind: string, outfit: Outfit): BattleUnit => {
  // "look: _noLook" takes the look out; the rest of the unit is kept as `unit`.
  const { look: _noLook, ...unit } = unitFromAdventurer(adventurer, maxHp(adventurer.stats, STAND_IN_LEVEL), {}, tile)
  return { ...unit, kind, outfit, weakSchools: undefined }
}
