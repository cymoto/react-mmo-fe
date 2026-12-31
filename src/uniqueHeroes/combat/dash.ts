/**
 * Dash (Noelani's skill, n): she moves in a straight line up, down, left or right, up to the
 * Dash's most tiles (6, in src/config/uniqueHeroes.ts), by the straight-line rules in straightLine.ts:
 * - She goes through enemies (and allies) and over lakes, without hurting anyone,
 * - but not through a mountain, an ice wall, a village wall or a cart or door (guess: those count as walls),
 * - and she can only land on a free tile: on the map, not a lake, with nobody standing there.
 * It's a line in her action popup; afterwards she can still shoot, and walk whatever is left of her
 * move (see heroTurn.ts). Then it waits 3 of her turns before she can use it again (n; dashWait.ts).
 *
 * Pure: no React, no timers.
 */
import type { SeededDice } from '../../core/random'
import { addLog, replaceUnit, type Battle } from '../../battle/battleState'
import { sameTile, type Tile } from '../../battle/grid'
import { withFacingToward } from '../../battle/board/facing'
import { readyAdventurer } from '../../battle/turns/actingUnit'
import { endTurnIfEveryoneActed } from '../../battle/turns/endTurn'
import type { BattleUnit } from '../../battle/units'
import { afterHeroAction, hasDashLeft } from './heroTurn'
import { dashOf } from './uniqueHeroUnit'
import { startDashWait } from './dashWait'
import { straightLineLandings } from './straightLine'

/** Every tile the unit could Dash to from where it stands now (none for a unit without Dash or with none left). */
export const dashLandings = (battle: Battle, unit: BattleUnit): Tile[] => {
  const dash = dashOf(unit)
  if (!dash || !hasDashLeft(unit)) return []
  return straightLineLandings(battle, unit.tile, dash.maxTiles)
}

/** True if the unit can Dash anywhere from here. */
export const canDash = (battle: Battle, unit: BattleUnit): boolean => {
  return dashLandings(battle, unit).length > 0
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
