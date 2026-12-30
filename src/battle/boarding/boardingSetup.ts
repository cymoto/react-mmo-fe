/**
 * Setting up a boarding battle: the fight on a ship's deck when one ship boards
 * another in a sea battle (see src/naval/boarding/boarding.ts, which starts it and works out
 * what happens to the two ships afterwards).
 *
 * n's plan:
 * - The boarders (the invaders) bring their riflemen and their captain.
 * - The defenders bring their riflemen, their crew and their captain.
 *   (The sea battle decides who brings what; this only puts them on the deck.)
 * - The player's riflemen are navy riflemen (garrison riflemen with muskets, in navy colours), their
 *   crew are sailors with wooden clubs, and their captain is the hero who captains the ship (see deckCrew.ts).
 * - Each rifleman and crewman, on both sides, is drawn from a sprite sheet of their own (see hasDeckSheet in deckCrew.ts).
 * - The pirates' riflemen, deckhands (their crew, also with clubs) and the Pirate
 *   Captain, with a pistol and a sword (see pirateCaptain.ts), are enemies.
 * - Every pirate rifleman carries PIRATE_RIFLEMAN_POTIONS potions (items, see src/items/battleItems.ts).
 *   The player's riflemen carry none; their captain brings the items they were given in the Barracks.
 * - A side wins by beating the other side's captain (see BattleUnit.captain).
 *
 * The deck is the boarded ship's (deckMap.ts). The player's people start on the left of
 * the masts, the pirates on the right: in each half the captain stands at the back, then
 * the riflemen, then the crew nearest the masts. Anyone who doesn't fit on their half
 * stays aboard their own ship, out of the fight.
 *
 * The fight brings its own supplies, plenty of them (like a garrison fight), so the
 * muskets never run out of gunpowder. Pure: a deck has no dice, so the same setup
 * always makes the same battle.
 */
import { BOARDING_PIRATE_CR, PIRATE_RIFLEMAN_POTIONS } from '../../config/boarding'
import { fightSupplies } from '../../config/fights'
import type { ShipKind } from '../../config/port'
import { addLog, startingBattle, withResult, type Battle } from '../battleState'
import { enemyUnit } from '../enemies/enemyUnits'
import type { Tile } from '../grid'
import type { BattleUnit, Side } from '../units'
import { NAVY_RIFLEMAN_KIND, NAVY_SAILOR_KIND, PIRATE_KINDS, navyRiflemanUnit, sailorUnit } from './deckCrew'
import { deckMap, deckSideTiles } from './deckMap'

/** How many riflemen and crew one side brings on deck. */
export interface DeckCount {
  riflemen: number
  crew: number
}

export interface BoardingSetup {
  /** The kind of the ship being boarded: the fight is on its deck. */
  deck: ShipKind
  /** True when the player's people are the boarders, false when the pirates boarded the player's ship. Only the opening words change. */
  playerBoards: boolean
  /** The player's people, and their captain (a hero's unit, or null for a ship that has none). */
  player: DeckCount & { captain: BattleUnit | null }
  /** The pirates' people. They always have the Pirate Captain. */
  pirates: DeckCount
}

/** The id of the Pirate Captain's unit. */
export const PIRATE_CAPTAIN_ID = 'pirate-captain'

/**
 * The unit kinds that count as riflemen and as crew, on either side (for counting who fell).
 * 'rifleman' and 'sailor' are the player's men in a boarding battle saved before they had sheets of their own.
 */
const RIFLEMAN_KINDS: readonly string[] = [NAVY_RIFLEMAN_KIND, 'rifleman', PIRATE_KINDS.rifleman]
const CREW_KINDS: readonly string[] = [NAVY_SAILOR_KIND, 'sailor', PIRATE_KINDS.crew]

/** The boarding battle on turn 1: both sides on the deck (see the top of this file). */
export const createBoardingBattle = (setup: BoardingSetup): Battle => {
  const map = deckMap(setup.deck)
  const player = onTiles(playerPeople(setup.player), deckSideTiles(map, 'left'))
  const pirates = onTiles(piratePeople(setup.pirates), deckSideTiles(map, 'right'))
  const battle = startingBattle({ map, units: [...player, ...pirates], start: [], supplies: fightSupplies() })
  return withResult(addLog(battle, ...openingLines(setup.playerBoards)))
}

/** What the log says first: who storms whose deck, how to win, and turn 1. */
const openingLines = (playerBoards: boolean): string[] => {
  const storm = playerBoards ? 'Your boarders storm the pirates’ deck!' : 'Pirates storm your deck!'
  return [storm, 'Beat the enemy captain to win the ship. If your captain falls, it’s lost.', 'Turn 1.']
}

// ---------------------------------------------------------------------------
// Who's on deck
// ---------------------------------------------------------------------------

/** The player's people, in the order they take their tiles: the captain (if any), the riflemen, the sailors. */
const playerPeople = (player: BoardingSetup['player']): BattleUnit[] => {
  const captain = player.captain ? [{ ...player.captain, captain: true }] : []
  const riflemen = numbered(player.riflemen, (n) => navyRiflemanUnit(n, OFF_DECK))
  const sailors = numbered(player.crew, (n) => sailorUnit(`sailor-${n}`, OFF_DECK))
  return [...captain, ...riflemen, ...sailors]
}

/** The pirates, in the order they take their tiles: the Pirate Captain, the riflemen, the deckhands. */
const piratePeople = (pirates: DeckCount): BattleUnit[] => {
  const captain = { ...pirate(PIRATE_KINDS.captain, PIRATE_CAPTAIN_ID), captain: true }
  const riflemen = numbered(pirates.riflemen, (n) => withPotions(pirate(PIRATE_KINDS.rifleman, `pirate-rifleman-${n}`)))
  const deckhands = numbered(pirates.crew, (n) => pirate(PIRATE_KINDS.crew, `pirate-deckhand-${n}`))
  return [captain, ...riflemen, ...deckhands]
}

/** Where people stand until they're put on the deck. */
const OFF_DECK: Tile = { x: 0, y: 0 }

/** A pirate of this enemy kind, at the boarding battle's challenge rating. */
const pirate = (kind: string, id: string): BattleUnit => {
  return enemyUnit(kind, id, OFF_DECK, BOARDING_PIRATE_CR)
}

/** A pirate rifleman carrying their potions. */
const withPotions = (unit: BattleUnit): BattleUnit => {
  return { ...unit, items: { potion: PIRATE_RIFLEMAN_POTIONS } }
}

/**
 * `count` units made by `make`, numbered from 1 (a count below 0, or not whole, makes none or rounds down).
 * A count that isn't a real number (NaN, or endless from a broken save) makes none too, since an endless list can't be made.
 */
const numbered = (count: number, make: (number: number) => BattleUnit): BattleUnit[] => {
  const usable = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0
  return Array.from({ length: usable }, (_, index) => make(index + 1))
}

/** Each unit on the next tile, in order. Units left over when the tiles run out stay off the deck (left out). */
const onTiles = (units: BattleUnit[], tiles: Tile[]): BattleUnit[] => {
  return units.slice(0, tiles.length).map((unit, index) => ({ ...unit, tile: tiles[index] }))
}

// ---------------------------------------------------------------------------
// Counting, for after the fight
// ---------------------------------------------------------------------------

/** How many of one side's riflemen and crew went on deck. */
export const placedOnDeck = (battle: Battle, side: Side): DeckCount => {
  return countOf(battle.units.filter((unit) => unit.side === side))
}

/** How many of one side's riflemen and crew fell on deck. */
export const fallenOnDeck = (battle: Battle, side: Side): DeckCount => {
  return countOf(battle.units.filter((unit) => unit.side === side && unit.hp <= 0))
}

/** How many riflemen and crew are among these units (captains count as neither). */
const countOf = (units: BattleUnit[]): DeckCount => {
  return {
    riflemen: units.filter((unit) => RIFLEMAN_KINDS.includes(unit.kind)).length,
    crew: units.filter((unit) => CREW_KINDS.includes(unit.kind)).length,
  }
}
