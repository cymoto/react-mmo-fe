/**
 * Dash (Noelani's skill, n): she moves in a straight line up, down, left or right, up to the
 * Dash's most tiles (6, in src/config/uniqueHeroes.ts).
 * - She goes through enemies (and allies) and over lakes, without hurting anyone,
 * - but not through a mountain, an ice wall, a village wall or a cart or door (guess: those count as walls),
 * - and she can only land on a free tile: on the map, not a lake, with nobody standing there.
 * It's a line in her action popup; afterwards she can still shoot, and walk whatever is left of her
 * move (see heroTurn.ts). Then it waits 3 of her turns before she can use it again (n; dashWait.ts).
 *
 * Pure: no React, no timers.
 */
import type { SeededDice } from '../../core/random'
import { addLog, replaceUnit, unitAt, type Battle } from '../../battle/battleState'
import { isInside, isLake, isRampart, isWall, sameTile, type Tile } from '../../battle/grid'
import { isStructure } from '../../battle/board/structures'
import { withFacingToward } from '../../battle/board/facing'
import { readyAdventurer } from '../../battle/turns/actingUnit'
import { endTurnIfEveryoneActed } from '../../battle/turns/endTurn'
import type { BattleUnit } from '../../battle/units'
import { afterHeroAction, hasDashLeft } from './heroTurn'
import { dashOf } from './uniqueHeroUnit'
import { startDashWait } from './dashWait'

/** One step right, down, left and up: the four ways a Dash can go. */
const DASH_WAYS: readonly Tile[] = [
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 0, y: -1 },
]

/** Every tile the unit could Dash to from where it stands now (none for a unit without Dash or with none left). */
export const dashLandings = (battle: Battle, unit: BattleUnit): Tile[] => {
  const dash = dashOf(unit)
  if (!dash || !hasDashLeft(unit)) return []
  return DASH_WAYS.flatMap((way) => landingsOneWay(battle, unit.tile, way, dash.maxTiles))
}

/** True if the unit can Dash anywhere from here. */
export const canDash = (battle: Battle, unit: BattleUnit): boolean => {
  return dashLandings(battle, unit).length > 0
}

/** The free tiles along one way, up to `maxTiles` out, stopping at the first wall or the map's edge. */
const landingsOneWay = (battle: Battle, from: Tile, way: Tile, maxTiles: number): Tile[] => {
  const landings: Tile[] = []
  for (let step = 1; step <= maxTiles; step++) {
    const tile = { x: from.x + way.x * step, y: from.y + way.y * step }
    if (stopsTheDash(battle, tile)) break
    if (canLandOn(battle, tile)) landings.push(tile)
  }
  return landings
}

/** True if the Dash can't go on past this tile: off the map, a mountain (or ice), a village wall, or a cart or door. */
const stopsTheDash = (battle: Battle, tile: Tile): boolean => {
  if (!isInside(battle.map, tile) || isWall(battle.map, tile) || isRampart(battle.map, tile)) return true
  const standing = unitAt(battle, tile)
  return standing !== undefined && isStructure(standing)
}

/** True if she can stop on this tile: not a lake, and nobody standing there. */
const canLandOn = (battle: Battle, tile: Tile): boolean => {
  return !isLake(battle.map, tile) && unitAt(battle, tile) === undefined
}

/**
 * The unit dashes to the tile (one of dashLandings). Her walk so far is locked in, she turns the way
 * she dashed, Dash starts its wait, and she stays ready to shoot or walk on. Hands back the same battle when the Dash isn't allowed.
 */
export const dashTo = (battle: Battle, unitId: string, to: Tile, dice: SeededDice): Battle => {
  const unit = readyAdventurer(battle, unitId)
  if (!unit || !dashLandings(battle, unit).some((tile) => sameTile(tile, to))) return battle
  // The wait starts first, so afterHeroAction sees she has no Dash left when it checks if her go is over.
  const recorded = afterHeroAction(battle, startDashWait(withFacingToward(unit, to)), 'dash')
  const dashed = replaceUnit(battle, { ...recorded, tile: { x: to.x, y: to.y } })
  return endTurnIfEveryoneActed(addLog(dashed, `${unit.name} dashes.`), dice)
}
