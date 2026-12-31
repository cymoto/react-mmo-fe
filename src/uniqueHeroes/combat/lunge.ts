/**
 * Vairess's punch (n: "she flies forward quickly and punches"): her normal attack.
 *
 * 1. The lunge: she flies up to her fists' `lungeTiles` (3, in src/config/uniqueHeroes.ts) in a
 *    straight line, up, down, left or right, by the same rules as Noelani's Dash (straightLine.ts):
 *    through units and over lakes, never through a mountain or wall, onto a free tile. She lands on
 *    a tile next to the enemy: the nearest one there is (fewest tiles lunged). Already next to it,
 *    she doesn't lunge at all.
 * 2. The punch: one melee strike, through the strike game like any melee hit (see strikeAttempt.ts),
 *    with her attack (Agility plus her gauntlets, see ../heroUnit.ts). It can be dodged as usual, and
 *    an enemy with a counter attack hits back (see counterAttack.ts). (No enemy parries in the game
 *    yet: only heroes do. If enemies ever get it, her punch is an ordinary melee hit for it.)
 *
 * One punch a turn, and it uses up her one action: no Fae talent after it that turn (oneAction.ts).
 * She can walk before it and walk the rest of her move after it (heroTurn.ts). In the battle it's the
 * Attack command (the menu calls it "Punch"; see attackUnit in playerTurn.ts, which hands it here).
 *
 * Pure: no React, no timers; every roll uses the seeded dice.
 */
import type { SeededDice } from '../../core/random'
import { addLog, findUnit, replaceUnit, type Battle } from '../../battle/battleState'
import { distance, sameTile, tileKey, type Tile } from '../../battle/grid'
import { counterAttack } from '../../battle/attacks/counterAttack'
import { strike } from '../../battle/attacks/strike'
import { withFacingToward } from '../../battle/board/facing'
import { judgeStrike } from '../../battle/minigames/strikeAttempt'
import { readyAdventurer } from '../../battle/turns/actingUnit'
import { endTurnIfEveryoneActed } from '../../battle/turns/endTurn'
import type { BattleUnit } from '../../battle/units'
import { afterHeroAction } from './heroTurn'
import { hasActionLeft } from './oneAction'
import { STRAIGHT_WAYS, straightLineLandings } from './straightLine'
import { fistsOf } from './uniqueHeroUnit'

/** Every tile her lunge could land on from where she stands now (none for a unit without fists). */
export const lungeLandings = (battle: Battle, unit: BattleUnit): Tile[] => {
  const fists = fistsOf(unit)
  return fists ? straightLineLandings(battle, unit.tile, fists.lungeTiles) : []
}

/**
 * Where she punches the target from: her own tile when she's already next to it, else the nearest
 * landing of her lunge that is next to it, or null when her lunge can't get her next to it.
 */
export const punchLanding = (battle: Battle, unit: BattleUnit, target: BattleUnit): Tile | null => {
  if (distance(unit.tile, target.tile) === 1) return unit.tile
  const beside = lungeLandings(battle, unit).filter((tile) => distance(tile, target.tile) === 1)
  return nearestTo(unit.tile, beside)
}

/** The tile closest to `from` (the first of them on a tie), or null for none. */
const nearestTo = (from: Tile, tiles: Tile[]): Tile | null => {
  return tiles.reduce<Tile | null>((best, tile) => (best === null || distance(from, tile) < distance(from, best) ? tile : best), null)
}

/**
 * True if the unit can punch the target now: it has fists, its one action is still free this turn,
 * the target is a standing enemy, and her lunge can get her next to it.
 */
export const canPunch = (battle: Battle, unit: BattleUnit, target: BattleUnit): boolean => {
  if (!fistsOf(unit) || !hasActionLeft(unit)) return false
  if (target.side === unit.side || target.hp <= 0) return false
  return punchLanding(battle, unit, target) !== null
}

/** Every tile she could punch (for the red tint on the board): next to her, and next to every tile her lunge could land on. */
export const punchReachTiles = (battle: Battle, unit: BattleUnit): Set<string> => {
  if (!fistsOf(unit)) return new Set()
  const froms = [unit.tile, ...lungeLandings(battle, unit)]
  const tiles = froms.flatMap((from) => STRAIGHT_WAYS.map((way) => ({ x: from.x + way.x, y: from.y + way.y })))
  return new Set(tiles.filter((tile) => !sameTile(tile, unit.tile)).map(tileKey))
}

/**
 * She lunges next to the target and punches it. `strikeGame` is where the marker stopped in the
 * strike game (see strikeAttempt.ts); left out, it's a plain hit. Afterwards she can walk the rest of
 * her move (see heroTurn.ts). Hands back the same battle when the punch isn't allowed.
 */
export const punchAt = (battle: Battle, unitId: string, targetId: string, dice: SeededDice, strikeGame?: unknown): Battle => {
  const unit = readyAdventurer(battle, unitId)
  const target = findUnit(battle, targetId)
  if (!unit || !target || !canPunch(battle, unit, target)) return battle
  const landing = punchLanding(battle, unit, target) ?? unit.tile
  const lunged = lungeTo(battle, unit, target, landing)
  const punched = strike(lunged, unit.id, target.id, dice, { power: judgeStrike(unit, strikeGame).power })
  // An enemy with a counter attack hits back at the punch, if it's still standing (see counterAttack.ts).
  return endTurnIfEveryoneActed(counterAttack(punched, unit.id, target.id, dice), dice)
}

/**
 * She turns to the target, her walk so far is locked in and her action is used (heroTurn.ts, measured
 * from where she really walked), then she flies to the landing. The log says so when she moved.
 */
const lungeTo = (battle: Battle, unit: BattleUnit, target: BattleUnit, landing: Tile): Battle => {
  const recorded = afterHeroAction(battle, withFacingToward(unit, target.tile), 'punch')
  const moved = replaceUnit(battle, { ...recorded, tile: { x: landing.x, y: landing.y } })
  return sameTile(landing, unit.tile) ? moved : addLog(moved, `${unit.name} lunges at ${target.name}.`)
}
