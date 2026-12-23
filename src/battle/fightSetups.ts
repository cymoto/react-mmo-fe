/**
 * Setting up the battles a village's garrison troops fight. Only troops fight
 * (no heroes), and the player leads them like heroes: walk, attack, cast, and
 * the quick-time games for parrying, casting and aiming.
 *
 * - An ambush (a convoy attacked on the road): the convoy's cart in the
 *   middle of the map, the troops that rode with it around it (guards right
 *   beside it), and enemies spread all round the edges of the map. The
 *   enemies go for the cart; lose it, or every troop, and the ambush is lost.
 * - A defense (a village attacked): a wall down the left part of the map
 *   with a two-door gate in the middle. The troops start inside, the
 *   enemies on the right. Enemies must break a door (10 HP each) to get in,
 *   and nobody walks through the wall or a standing door, but shots and
 *   spells fly over the wall for both sides.
 * Either way, the battle is won when every enemy has fallen.
 *
 * The fight's strength (1 or more) says how many enemies come and how tough
 * they are (see fightLineup.ts). Troops get stronger with the garrison's
 * level (see troops.ts). The fight brings its own supplies, plenty of them,
 * so troops never run out of gunpowder or reverence (see fightSupplies).
 *
 * Troops that don't fit on the map stay back (battle.reserveTroops): they
 * miss the fight and come home safe. Afterwards survivingTroops says how
 * many of each kind are left.
 *
 * Everything here is pure and uses only the seeded dice, so the same setup
 * always makes the same battle.
 */
import { AMBUSH_ENEMIES, CART_TILE, fightSupplies, GATE_ROWS, RAID_ENEMIES, WALL_COLUMN } from '../config/fights'
import { noTroops, type TroopCounts, type TroopKind } from '../config/troops'
import type { SeededDice } from '../core/random'
import { addLog, withResult, type Battle } from './battleState'
import { ambushMap, edgeRing, gateTiles, innerTiles, insideTiles, raidSpawnTiles, villageMap } from './fightMaps'
import { fightChallengeRating, fightLineup } from './fightLineup'
import { distance, tileKey, type BattleMap, type Tile } from './grid'
import { structureUnit } from './structures'
import { troopId, troopKindOf, troopUnit } from './troops'
import { enemyUnit, isAlive, type BattleUnit } from './units'

/** What a garrison fight needs to know. */
export interface FightSetup {
  /** How many of each kind of troop fight. */
  troops: TroopCounts
  /** The village's garrison level: every level above 1 makes every troop stronger. */
  garrisonLevel: number
  /** How hard the fight is: 1 or more, bigger is harder (see fightLineup.ts). */
  strength: number
  dice: SeededDice
}

/**
 * The order troops are placed in, front line first: guards take the spots
 * nearest the danger (beside the cart, or by the gate), mortarmen the furthest.
 */
const PLACING_ORDER: readonly TroopKind[] = ['guard', 'rifleman', 'priest', 'mortarman']

/**
 * Where inside the wall each kind likes to stand, as a column: guards right
 * behind the gate, riflemen and priests a step back, mortarmen at the very
 * back (a mortar can't hit anyone within 4 tiles, so it wants room).
 */
const DEFENSE_COLUMN: Record<TroopKind, number> = {
  guard: WALL_COLUMN - 1,
  rifleman: WALL_COLUMN - 2,
  priest: WALL_COLUMN - 2,
  mortarman: 0,
}

/** The id of the convoy's cart. */
export const CART_ID = 'cart'

// ---------------------------------------------------------------------------
// The ambush
// ---------------------------------------------------------------------------

/** A convoy ambushed on the road: the cart in the middle, its troops around it, and enemies coming from every edge. */
export function createAmbushBattle(setup: FightSetup): Battle {
  const map = ambushMap(setup.dice)
  const cart = structureUnit('cart', CART_ID, CART_TILE)
  const placed = placeTroops(setup, tilesNearestTo(innerTiles(map), CART_TILE), () => 0)
  const enemies = enemiesOn(spreadAlong(edgeRing(map), fightLineup(AMBUSH_ENEMIES, setup.strength).length, setup.dice), AMBUSH_ENEMIES, setup)
  return startFight(map, [...placed.units, cart, ...enemies], placed.reserves, 'The convoy is ambushed! Protect the cart.')
}

/** The tiles in order of steps from `centre`, nearest first (row by row on a tie), without `centre` itself. */
function tilesNearestTo(tiles: Tile[], centre: Tile): Tile[] {
  return tiles.filter((tile) => distance(tile, centre) > 0).sort((a, b) => distance(a, centre) - distance(b, centre))
}

/**
 * `count` tiles spread evenly round a ring of tiles (like the map's edge), so the
 * enemies come from every side. Where the spreading starts is rolled with the dice.
 */
function spreadAlong(ring: Tile[], count: number, dice: SeededDice): Tile[] {
  const taken = Math.min(count, ring.length)
  if (taken === 0) return []
  const gap = ring.length / taken
  const start = dice.next() * gap
  return Array.from({ length: taken }, (_, index) => ring[Math.floor(start + index * gap) % ring.length])
}

// ---------------------------------------------------------------------------
// The village defense
// ---------------------------------------------------------------------------

/** A village attacked: its troops behind the wall on the left, the raiders on the right, and two doors in the gate. */
export function createDefenseBattle(setup: FightSetup): Battle {
  const map = villageMap()
  const doors = gateTiles().map((tile, index) => structureUnit('door', `door-${index + 1}`, tile, index + 1))
  const placed = placeTroops(setup, insideTiles(map), defenseSpotScore)
  const raiders = enemiesOn(raidSpawnTiles(map, setup.dice), RAID_ENEMIES, setup)
  return startFight(map, [...placed.units, ...doors, ...raiders], placed.reserves, 'Raiders at the gate! Hold the village.')
}

/** How good a tile inside the wall is for a kind of troop (lower is better): its own column first, then near the gate's middle. */
function defenseSpotScore(kind: TroopKind, tile: Tile): number {
  const gateMiddle = (GATE_ROWS[0] + GATE_ROWS[GATE_ROWS.length - 1]) / 2
  return Math.abs(tile.x - DEFENSE_COLUMN[kind]) * 10 + Math.abs(tile.y - gateMiddle)
}

// ---------------------------------------------------------------------------
// Placing everyone
// ---------------------------------------------------------------------------

/** The troops placed on the map, and how many of each didn't fit. */
interface PlacedTroops {
  units: BattleUnit[]
  reserves: TroopCounts
}

/**
 * Puts the troops on free tiles, front line first (PLACING_ORDER). Each troop takes
 * the best free tile: the lowest `score`, and on a tie the first in `tiles`.
 * Once the tiles run out, the rest are counted as reserves.
 */
function placeTroops(setup: FightSetup, tiles: Tile[], score: (kind: TroopKind, tile: Tile) => number): PlacedTroops {
  const free = [...tiles]
  const units: BattleUnit[] = []
  const reserves = noTroops()
  for (const kind of PLACING_ORDER) {
    for (let number = 1; number <= wholeCount(setup.troops[kind]); number++) {
      const tile = takeBestTile(free, (candidate) => score(kind, candidate))
      if (tile) units.push(troopUnit(kind, setup.garrisonLevel, troopId(kind, number), tile))
      else reserves[kind]++
    }
  }
  return { units, reserves }
}

/** Takes the lowest-scoring tile out of `free` (the first one on a tie) and gives it back, or undefined if none are left. */
function takeBestTile(free: Tile[], score: (tile: Tile) => number): Tile | undefined {
  if (free.length === 0) return undefined
  const best = free.reduce((chosen, tile) => (score(tile) < score(chosen) ? tile : chosen))
  free.splice(free.indexOf(best), 1)
  return best
}

/** A troop count as a whole number, 0 or more (counts are plain data from the save, so the rules check). */
function wholeCount(count: number): number {
  return Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0
}

/** The fight's enemies ("e1", "e2"...) from the pool, at the strength's challenge rating, one on each of these tiles (extras stay away). */
function enemiesOn(tiles: Tile[], pool: readonly string[], setup: FightSetup): BattleUnit[] {
  const challengeRating = fightChallengeRating(setup.strength)
  return fightLineup(pool, setup.strength)
    .slice(0, tiles.length)
    .map((kind, index) => enemyUnit(kind, `e${index + 1}`, tiles[index], challengeRating))
}

/** The battle's starting data, on your turn 1. It's lost at once if no troop came (nobody to fight). */
function startFight(map: BattleMap, units: BattleUnit[], reserves: TroopCounts, opening: string): Battle {
  const battle: Battle = {
    map,
    units: withoutClashes(units),
    turn: 1,
    result: 'fighting',
    start: [],
    enemyPhasesDone: 0,
    parry: null,
    log: [],
    scenes: [],
    nextSceneId: 1,
    ice: [],
    supplies: fightSupplies(),
    reserveTroops: reserves,
  }
  return withResult(addLog(battle, opening, 'Turn 1.'))
}

/** The units with any that would stand on an already taken tile left out (a safety net: the tile lists never overlap). */
function withoutClashes(units: BattleUnit[]): BattleUnit[] {
  const taken = new Set<string>()
  return units.filter((unit) => {
    const key = tileKey(unit.tile)
    if (taken.has(key)) return false
    taken.add(key)
    return true
  })
}

// ---------------------------------------------------------------------------
// After the fight
// ---------------------------------------------------------------------------

/** How many troops of each kind are still standing (HP above 0), read from their "troop-<kind>-<n>" ids, plus any that stayed back. */
export function survivingTroops(battle: Battle): TroopCounts {
  const counts: TroopCounts = { ...noTroops(), ...battle.reserveTroops }
  for (const unit of battle.units) {
    const kind = troopKindOf(unit.id)
    if (kind && isAlive(unit)) counts[kind]++
  }
  return counts
}
