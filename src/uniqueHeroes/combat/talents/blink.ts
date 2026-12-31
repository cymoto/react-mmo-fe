/**
 * Blink (Vairess's Fae talent, n): she vanishes and pops up on any free tile within BLINK_RANGE (15)
 * steps, straight through walls and units. She flies, so she can land on a mountain, but not on a lake
 * (n), on a village wall (guess: walls still stop her), or where anyone stands (a cart or door too).
 * She can walk the rest of her move afterwards (see ../oneAction.ts and ../heroTurn.ts).
 *
 * Pure: no React, no timers.
 */
import { BLINK_RANGE } from '../../../config/faeTalents'
import { unitAt, type Battle } from '../../../battle/battleState'
import { distance, everyTile, isLake, isRampart, sameTile, type Tile } from '../../../battle/grid'
import type { BattleUnit } from '../../../battle/units'

/** Every tile she could Blink to from where she stands. */
export const blinkLandings = (battle: Battle, unit: BattleUnit): Tile[] => {
  return everyTile(battle.map).filter((tile) => isInBlinkRange(unit, tile) && canBlinkOnto(battle, tile))
}

/** True if she could Blink to this tile. */
export const canBlinkTo = (battle: Battle, unit: BattleUnit, tile: Tile): boolean => {
  return blinkLandings(battle, unit).some((landing) => sameTile(landing, tile))
}

/** True for a tile at least 1 and at most BLINK_RANGE steps from her. */
const isInBlinkRange = (unit: BattleUnit, tile: Tile): boolean => {
  const steps = distance(unit.tile, tile)
  return steps >= 1 && steps <= BLINK_RANGE
}

/** True for a tile she can stop on: not a lake or a village wall, and nobody standing there. */
const canBlinkOnto = (battle: Battle, tile: Tile): boolean => {
  return !isLake(battle.map, tile) && !isRampart(battle.map, tile) && unitAt(battle, tile) === undefined
}
