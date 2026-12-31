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
 *
 * Some weapons are harder to swing well (the great hammer): their strike
 * difficulty (STRIKE_DIFFICULTIES in the config) narrows the green and yellow
 * zones, which the rules judge with here, and the screen makes the marker
 * faster and jumpier (see src/ui/battle/minigames/strike/strikeSlider.ts). Penelope's spiked club
 * isn't an armory weapon, so its difficulty comes from her kit (club.strikeDifficulty in src/config/uniqueHeroes.ts).
 */
import {
  GREEN_HALF_WIDTH,
  GREEN_POWER,
  RED_POWER,
  STRIKE_DIFFICULTIES,
  YELLOW_HALF_WIDTH,
  YELLOW_POWER,
  type StrikeDifficulty,
} from '../../config/strikeGame'
import { gearInfo, isGearId } from '../../gear/gear'
import { needsAim } from './aimAttempt'
import type { BattleUnit } from '../units'
import { clubOf } from '../../uniqueHeroes/combat/uniqueHeroUnit'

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
export const needsStrike = (unit: BattleUnit): boolean => {
  return unit.side === 'party' && !needsAim(unit)
}

/** How far the green and yellow zones reach either side of the middle, for one strike (from -1 to 1, like positions). */
export interface StrikeZones {
  greenHalfWidth: number
  yellowHalfWidth: number
}

/** The zones with a normal weapon (straight from the config). */
const NORMAL_ZONES: StrikeZones = { greenHalfWidth: GREEN_HALF_WIDTH, yellowHalfWidth: YELLOW_HALF_WIDTH }

/**
 * How hard the unit's weapon is to swing well: its `strikeDifficulty` from the weapons config
 * (or Penelope's club's, from her kit), or 'normal' for bare hands, most weapons, and a unit whose
 * weapon is missing or unknown (older saves).
 */
export const strikeDifficultyOf = (unit: BattleUnit): StrikeDifficulty => {
  const club = clubOf(unit)
  if (club) return STRIKE_DIFFICULTIES[club.strikeDifficulty]
  const weapon = unit.weapon
  if (!weapon || !isGearId(weapon)) return STRIKE_DIFFICULTIES.normal
  return STRIKE_DIFFICULTIES[gearInfo(weapon).strikeDifficulty ?? 'normal']
}

/** The green and yellow zones for this unit's strikes: the normal ones, shrunk by their weapon's difficulty. */
export const strikeZonesFor = (unit: BattleUnit): StrikeZones => {
  const { greenScale, yellowScale } = strikeDifficultyOf(unit)
  return { greenHalfWidth: GREEN_HALF_WIDTH * greenScale, yellowHalfWidth: YELLOW_HALF_WIDTH * yellowScale }
}

/** The zone of the bar at this place: green in the middle, yellow either side, red at the ends (and anywhere off the bar). */
export const strikeZoneAt = (position: number, zones: StrikeZones = NORMAL_ZONES): StrikeZone => {
  const fromMiddle = Math.abs(position)
  if (fromMiddle <= zones.greenHalfWidth) return 'green'
  if (fromMiddle <= zones.yellowHalfWidth) return 'yellow'
  return 'red'
}

/** How the unit's strike went, from what the screen sent (`strike`, checked here). A ranged or enemy attack is always a plain hit. */
export const judgeStrike = (unit: BattleUnit, strike: unknown): StrikeJudgement => {
  if (!needsStrike(unit) || !strike || typeof strike !== 'object') return PLAIN_STRIKE
  const zone = strikeZoneAt(readPosition(strike as Partial<StrikeAttempt>), strikeZonesFor(unit))
  return { zone, power: ZONE_POWER[zone] }
}

/** The strike's place, made safe: anything that isn't a real place on the bar (missing, not a number) counts as off the end. */
const readPosition = (strike: Partial<StrikeAttempt>): number => {
  const value = strike.position
  return typeof value === 'number' && Number.isFinite(value) ? value : Infinity
}
