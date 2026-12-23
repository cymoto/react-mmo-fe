/**
 * Judging a melee strike: where the player stopped the marker in the strike
 * game (a marker wandering along a green / yellow / red bar; they stop it
 * with Space, a click or a tap), turned into how hard the hit lands. The game
 * and its numbers are in src/config/strikeGame.ts.
 *
 * Only an adventurer's melee attack (a weapon that reaches only the next
 * tile) goes through the strike game; ranged attacks go through the aiming
 * game (aimAttempt.ts), and every enemy attack hits as it always has.
 *
 * The screen runs the game and measures it; the rules only get the plain
 * number (a StrikeAttempt) with the attack command. Since a command can come
 * from anywhere, the number is checked here: anything that makes no sense
 * counts as a red (weak) hit. No strike at all (old callers) is a plain hit
 * at 1x, as before the strike game.
 * (The hit still rolls for a dodge as usual; the power goes on the damage in strike.ts.)
 */
import { GREEN_HALF_WIDTH, GREEN_POWER, RED_POWER, YELLOW_HALF_WIDTH, YELLOW_POWER } from '../config/strikeGame'
import { needsAim } from './aimAttempt'
import type { BattleUnit } from './units'

/** What the screen measured when the player stopped the marker. */
export interface StrikeAttempt {
  /** Where the marker stopped on the bar: -1 is the left end, 0 the middle, 1 the right end. */
  position: number
}

/** The three zones of the bar, from the middle out. */
export type StrikeZone = 'green' | 'yellow' | 'red'

/** How a strike went: the zone it stopped in (null for a plain hit with no strike game) and its damage multiplier. */
export interface StrikeJudgement {
  zone: StrikeZone | null
  power: number
}

/** A melee hit with no strike game: it goes ahead as before, at 1x. */
const PLAIN_STRIKE: StrikeJudgement = { zone: null, power: 1 }

/** Each zone's damage multiplier (from src/config/strikeGame.ts). */
const ZONE_POWER: Record<StrikeZone, number> = { green: GREEN_POWER, yellow: YELLOW_POWER, red: RED_POWER }

/** True if the unit's normal attack goes through the strike game: an adventurer whose attack reaches only the next tile. */
export function needsStrike(unit: BattleUnit): boolean {
  return unit.side === 'party' && !needsAim(unit)
}

/** The zone of the bar at this place: green in the middle, yellow either side, red at the ends (and anywhere off the bar). */
export function strikeZoneAt(position: number): StrikeZone {
  const fromMiddle = Math.abs(position)
  if (fromMiddle <= GREEN_HALF_WIDTH) return 'green'
  if (fromMiddle <= YELLOW_HALF_WIDTH) return 'yellow'
  return 'red'
}

/** How the unit's strike went, from what the screen sent (`strike`, checked here). A ranged or enemy attack is always a plain hit. */
export function judgeStrike(unit: BattleUnit, strike: unknown): StrikeJudgement {
  if (!needsStrike(unit) || !strike || typeof strike !== 'object') return PLAIN_STRIKE
  const zone = strikeZoneAt(readPosition(strike as Partial<StrikeAttempt>))
  return { zone, power: ZONE_POWER[zone] }
}

/** The strike's place, made safe: anything that isn't a real place on the bar (missing, not a number) counts as off the end. */
function readPosition(strike: Partial<StrikeAttempt>): number {
  const value = strike.position
  return typeof value === 'number' && Number.isFinite(value) ? value : Infinity
}
