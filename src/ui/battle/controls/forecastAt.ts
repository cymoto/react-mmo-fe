/**
 * The hit forecast under the mouse (ForecastPopup.tsx shows it): while about to attack or cast on
 * an enemy, its dodge chance and the damage the move would do. A plain function of the battle and
 * the current mode (see battleModes.ts), so it can be tested without drawing anything.
 */
import { hitForecast, type HitForecast } from '../../../battle/attacks/forecast'
import { livingUnits, type Battle } from '../../../battle/battleState'
import { sameTile, type Tile } from '../../../battle/grid'
import type { BattleUnit } from '../../../battle/units'
import { withTwinPistolsInHand } from '../../../uniqueHeroes/combat/twinPistols'
import { isMenuOpen, isTalentMove, shownMove, type Mode, type Move } from './battleModes'
import { sidearmInHand } from './battleTargets'

/** The hit the mouse is on right now: who would hit whom, and what it would do. */
export interface Forecast {
  attacker: BattleUnit
  target: BattleUnit
  hit: HitForecast
}

/**
 * The forecast for the enemy under the mouse, if the current move (or a
 * normal attack, while the menu is up) can hit it. Heals and aimed spells
 * get none: a heal isn't a hit, and an aimed spell shows its tiles instead
 * (the caller leaves aimed spells out).
 */
export const forecastAt = (battle: Battle, mode: Mode, unit: BattleUnit | undefined, targets: Set<string>, tile: Tile | undefined): Forecast | null => {
  if (!unit || !tile || !isMenuOpen(mode)) return null
  const target = livingUnits(battle, 'enemy').find((enemy) => sameTile(enemy.tile, tile))
  if (!target || !targets.has(target.id)) return null
  return { attacker: unit, target, hit: forecastFor(battle, unit, shownMove(mode), target) }
}

/** The forecast of one move on the target: the default captain's pistol (or Noelani's twin pistols) is forecast as a normal attack with the gun in hand. */
const forecastFor = (battle: Battle, unit: BattleUnit, move: Move, target: BattleUnit): HitForecast => {
  if (move === 'pistol') return hitForecast(sidearmInHand(unit), 'attack', target, battle.map)
  // Dash never hits anyone; it never gets this far (no unit is its target).
  if (move === 'dash' || isTalentMove(move)) return { dodgePercent: 0, minDamage: 0, maxDamage: 0 }
  return hitForecast(withTwinPistolsInHand(unit), move, target, battle.map)
}
