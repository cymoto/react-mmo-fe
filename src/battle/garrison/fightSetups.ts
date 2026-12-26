/**
 * Setting up the battles a village's garrison troops fight. Only troops fight
 * (no heroes), and the player leads them like heroes: walk, attack, cast, and
 * the quick-time games for parrying, casting and aiming.
 *
 * - An ambush (a convoy attacked on the road): the convoy's 7 carts in a ring
 *   in the middle of the map (open at the top, see fightMaps.ts), the troops
 *   that rode with it just outside the ring (guards right beside a cart), and
 *   enemies spread all round the edges of the map. The enemies go for the
 *   carts. Carts block walking but not shots or spells. Lose every cart, or
 *   every troop, and the ambush is lost; a cart destroyed in a won ambush
 *   loses its share of the load (see map/raids/fightBattles.ts).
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
 * Where each troop stands is worked out in troopPlacement.ts.
 * Troops that don't fit on the map stay back (battle.reserveTroops): they
 * miss the fight and come home safe. Afterwards survivingTroops says how
 * many of each kind are left.
 *
 * Everything here is pure and uses only the seeded dice, so the same setup
 * always makes the same battle.
 */
import { isEnemyKind } from '../../config/enemies'
import { AMBUSH_ENEMIES, fightSupplies, GATE_ROWS, RAID_ENEMIES, RAID_ENEMY_SCALE, WALL_COLUMN } from '../../config/fights'
import { noTroops, type TroopCounts, type TroopKind } from '../../config/troops'
import type { SeededDice } from '../../core/random'
import { addLog, startingBattle, withResult, type Battle } from '../battleState'
import { ambushMap, ambushStartTiles, cartRingTiles, edgeRing, gateTiles, insideTiles, raidSpawnTiles, spreadAlong, villageMap } from './fightMaps'
import { fightChallengeRating, fightLineup } from './fightLineup'
import { tileKey, type BattleMap, type Tile } from '../grid'
import { structureUnit } from '../board/structures'
import { placeTroops } from './troopPlacement'
import { troopKindOf } from './troops'
import { enemyUnit } from '../enemies/enemyUnits'
import { isAlive, type BattleUnit } from '../units'

/** What a garrison fight needs to know. */
export interface FightSetup {
  /** How many of each kind of troop fight. */
  troops: TroopCounts
  /** The village's garrison level: every level above 1 makes every troop stronger. */
  garrisonLevel: number
  /** How hard the fight is: 1 or more, bigger is harder (see fightLineup.ts). */
  strength: number
  dice: SeededDice
  /**
   * Optional: exactly which enemy kinds come, in order (the Info tab's battle
   * playground picks them by hand). Left out, the fight's strength picks them.
   */
  enemies?: readonly string[]
  /** Optional: the enemies' challenge rating. Left out, the fight's strength sets it. */
  challengeRating?: number
}

/**
 * Where inside the wall each kind likes to stand, as a column: guards and
 * pirate mercenaries (both melee, the front line) right behind the gate, riflemen and priests a step back, mortarmen at the very
 * back (a mortar can't hit anyone within 4 tiles, so it wants room).
 */
const DEFENSE_COLUMN: Record<TroopKind, number> = {
  guard: WALL_COLUMN - 1,
  rifleman: WALL_COLUMN - 2,
  priest: WALL_COLUMN - 2,
  mortarman: 0,
  pirate: WALL_COLUMN - 1,
}

/** The id of the convoy's cart number `number` (1 to 7): "cart-1". */
export function cartId(number: number): string {
  return `cart-${number}`
}

// ---------------------------------------------------------------------------
// The ambush
// ---------------------------------------------------------------------------

/** A convoy ambushed on the road: its carts in a ring in the middle, its troops just outside, and enemies coming from every edge. */
export function createAmbushBattle(setup: FightSetup): Battle {
  // The map is rolled first, then the enemies' spots: always in that order, so the same dice give the same fight.
  const map = ambushMap(setup.dice)
  // Nearest the ring first, and every kind is happy anywhere: so the guards (placed first) stand right beside a cart.
  const placed = placeTroops(setup.troops, setup.garrisonLevel, ambushStartTiles(map), anyTileWillDo)
  const enemies = enemiesOn(ambushSpawnTiles(map, setup), AMBUSH_ENEMIES, setup)
  return startFight(map, [...placed.units, ...convoyCarts(), ...enemies], placed.reserves, 'The convoy is ambushed! Protect the carts.')
}

/** The convoy's carts, "Convoy cart 1" to 7, one on each tile of the ring, at full HP. */
function convoyCarts(): BattleUnit[] {
  return cartRingTiles().map((tile, index) => structureUnit('cart', cartId(index + 1), tile, index + 1))
}

/** In an ambush, every tile scores the same, so troops simply take the next tile in the list. */
function anyTileWillDo(): number {
  return 0
}

/** Where an ambush's enemies start: one spot for each, spread evenly round the map's edge. */
function ambushSpawnTiles(map: BattleMap, setup: FightSetup): Tile[] {
  return spreadAlong(edgeRing(map), enemyKinds(setup).length, setup.dice)
}

// ---------------------------------------------------------------------------
// The village defense
// ---------------------------------------------------------------------------

/** A village attacked: its troops behind the wall on the left, the raiders on the right, and two doors in the gate. */
export function createDefenseBattle(setup: FightSetup): Battle {
  const map = villageMap()
  const doors = gateTiles().map((tile, index) => structureUnit('door', `door-${index + 1}`, tile, index + 1))
  const placed = placeTroops(setup.troops, setup.garrisonLevel, insideTiles(map), defenseSpotScore)
  // Raiders come in bigger numbers than an ambush of the same strength (RAID_ENEMY_SCALE, n asked).
  const raiders = enemiesOn(raidSpawnTiles(map, setup.dice), RAID_ENEMIES, setup, RAID_ENEMY_SCALE)
  return startFight(map, [...placed.units, ...doors, ...raiders], placed.reserves, 'Raiders at the gate! Hold the village.')
}

/** The row halfway between the gate's top and bottom tiles (3.5 for a gate on rows 3 and 4). */
const GATE_MIDDLE_ROW = (GATE_ROWS[0] + GATE_ROWS[GATE_ROWS.length - 1]) / 2

/**
 * How good a tile inside the wall is for a kind of troop (lower is better): its own
 * column first (each column off costs 10, more than any row can), then near the gate's middle.
 */
function defenseSpotScore(kind: TroopKind, tile: Tile): number {
  return Math.abs(tile.x - DEFENSE_COLUMN[kind]) * 10 + Math.abs(tile.y - GATE_MIDDLE_ROW)
}

// ---------------------------------------------------------------------------
// The enemies, and the battle itself
// ---------------------------------------------------------------------------

/**
 * The fight's enemies ("e1", "e2"...), at the fight's challenge rating, one on each of these tiles (extras stay away).
 * `scale` brings that many times the usual number (see fightLineup).
 */
function enemiesOn(tiles: Tile[], pool: readonly string[], setup: FightSetup, scale = 1): BattleUnit[] {
  const challengeRating = setup.challengeRating ?? fightChallengeRating(setup.strength)
  return enemyKinds(setup, pool, scale)
    .slice(0, tiles.length)
    .map((kind, index) => enemyUnit(kind, `e${index + 1}`, tiles[index], challengeRating))
}

/**
 * Which enemy kinds come: the ones picked by hand if the setup has them
 * (anything that isn't a real enemy kind left out), otherwise the strength's
 * lineup from the pool (see fightLineup.ts).
 */
function enemyKinds(setup: FightSetup, pool: readonly string[] = AMBUSH_ENEMIES, scale = 1): string[] {
  if (setup.enemies) return setup.enemies.filter(isEnemyKind)
  return fightLineup(pool, setup.strength, scale)
}

/** The battle's starting data, on your turn 1. It's lost at once if no troop came (nobody to fight). */
function startFight(map: BattleMap, units: BattleUnit[], reserves: TroopCounts, opening: string): Battle {
  const battle = startingBattle({ map, units: withoutClashes(units), start: [], supplies: fightSupplies(), reserveTroops: reserves })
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
