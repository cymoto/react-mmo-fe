/**
 * The marker of the strike game (see StrikeCard.tsx): where it is on the bar
 * at each moment, how restless it is for this attacker, and how the bar is
 * drawn. Plain functions, so they can be tested without a screen.
 *
 * Places on the bar go from -1 (the left end) through 0 (the middle) to 1
 * (the right end), the same numbers the rules judge (battle/strikeAttempt.ts).
 *
 * How it wanders: like the aiming game's crosshair (crosshair.ts), the marker
 * follows a few waves (sine waves) added together: a big slow sweep from side
 * to side, plus a middling wobble and a small quick jitter, at speeds that
 * don't line up, so it looks restless and random and doesn't repeat for a long while.
 *
 * A calmer attacker (more Toughness and Strength, or the Determination miracle)
 * gets a gentler path: the jitter waves shrink and the whole thing moves slower.
 * A harder weapon (the great hammer, see STRIKE_DIFFICULTIES in the config) does
 * the opposite: a faster marker and narrower green and yellow zones, and the great hammer's
 * marker moves by momentum instead of waves (see momentumSlider.ts).
 */
import { hasDetermination } from '../../../../battle/statusEffects/determination'
import type { StrikeZones } from '../../../../battle/minigames/strikeAttempt'
import type { BattleUnit } from '../../../../battle/units'
import { momentumAt, randomMomentumPath, type MomentumPath } from './momentumSlider'
import type { Room } from '../keyPush/keyPush'
import { DETERMINATION_STRIKE_CALM } from '../../../../config/miracles'
import {
  CALM_MAX,
  CALM_PER_STRENGTH,
  CALM_PER_TOUGHNESS,
  GREEN_HALF_WIDTH,
  SLIDER_REACH,
  SLIDER_SPEED_JITTER,
  SLIDER_WAVES,
  STRIKE_DIFFICULTIES,
  YELLOW_HALF_WIDTH,
  type StrikeDifficulty,
} from '../../../../config/strikeGame'

/** One wave of the marker's wandering. */
interface Wave {
  /** How much of the bar this wave covers (all the shares add up to 1). */
  share: number
  /** How many times a second it swings back and forth, at normal speed. */
  perSecond: number
  /** Where in its swing it starts, as a share of one swing (0 to 1). */
  phase: number
}

/** The marker's whole path for one strike. */
export interface SliderPath {
  waves: Wave[]
  /** How fast it all goes, as a multiplier: 1 for a restless attacker, lower for a calm one (see restlessness). */
  pace: number
  /** Set for a weapon whose marker moves by momentum (the great hammer): it's used instead of the waves (see momentumSlider.ts). */
  momentum?: MomentumPath
}

/**
 * How much the attacker's Toughness and Strength calm the marker, from 0 (not at all) up to CALM_MAX.
 * A unit from a battle saved before the strike game has neither number, which counts as 0.
 */
export function strikeCalm(attacker: BattleUnit): number {
  const toughness = Math.max(0, attacker.toughness ?? 0)
  const strength = Math.max(0, attacker.strength ?? 0)
  return Math.min(CALM_MAX, toughness * CALM_PER_TOUGHNESS + strength * CALM_PER_STRENGTH)
}

/**
 * How restless the marker is for this attacker, as a multiplier (1 = as wild as it gets):
 * Toughness and Strength calm it (strikeCalm), and the Determination miracle calms it more.
 */
export function restlessness(attacker: BattleUnit): number {
  const determination = hasDetermination(attacker) ? DETERMINATION_STRIKE_CALM : 1
  return (1 - strikeCalm(attacker)) * determination
}

/**
 * A new path for one strike, from a source of random numbers from 0 to 1 (the card uses
 * Math.random, which is fine here: the path is only for show, and the rules judge where it stopped).
 * `restless` (see restlessness) shrinks the jitter waves and slows the whole path.
 * `difficulty` (the weapon's, see strikeDifficultyOf in battle/strikeAttempt.ts) grows the
 * jitter waves and speeds the whole path up; 'normal' changes nothing.
 */
export function randomSliderPath(random: () => number, restless = 1, difficulty: StrikeDifficulty = STRIKE_DIFFICULTIES.normal): SliderPath {
  const jitter = restless * difficulty.jitterScale
  const raw = SLIDER_WAVES.map(({ share, perSecond, calmable }) => ({
    share: calmable ? share * jitter : share,
    // random() * 2 - 1 is -1 to 1, so each speed is nudged anywhere from -JITTER to +JITTER.
    perSecond: perSecond * (1 + (random() * 2 - 1) * SLIDER_SPEED_JITTER),
    phase: random(),
  }))
  // Shrinking the jitter waves leaves the shares adding up to less than 1, so they're scaled back up to 1:
  // the big sweep then covers more of the bar, and the marker still reaches every zone.
  const total = raw.reduce((sum, wave) => sum + wave.share, 0)
  const path = { waves: raw.map((wave) => ({ ...wave, share: wave.share / total })), pace: restless * difficulty.speedScale }
  // A momentum weapon picks its pushes after the waves, so every other weapon's path stays exactly as it was.
  return difficulty.momentum ? { ...path, momentum: randomMomentumPath(random) } : path
}

/**
 * Where the marker is `elapsedMs` after the card opened, from -1 to 1. `speed` makes it faster
 * (above 1) or slower (below 1): the card passes SLIDER_SPEED divided by the fight speed setting's time.
 */
export function sliderAt(path: SliderPath, elapsedMs: number, speed: number): number {
  // A momentum marker (the great hammer) works out its own place from its pushes.
  if (path.momentum) return momentumAt(path.momentum, elapsedMs * speed * path.pace)
  const seconds = (elapsedMs / 1000) * speed * path.pace
  // A whole swing is 2 x pi in radians, so a wave at `perSecond` goes perSecond x 2 x pi radians a second.
  const sum = path.waves.reduce((total, wave) => total + wave.share * Math.sin(2 * Math.PI * (wave.perSecond * seconds + wave.phase)), 0)
  // SLIDER_REACH is a little over 1 so the marker can touch the ends; clamping keeps it on the bar.
  return clamp(sum * SLIDER_REACH, -1, 1)
}

/**
 * How far the keys may push the marker from `base` (where it is on its own path) without leaving the
 * bar: up to each end, and never more than `maxOffset` (see STRIKE_KEY_PUSH in the config).
 */
export function barRoom(base: number, maxOffset: number): Room {
  return { low: Math.max(-maxOffset, -1 - base), high: Math.min(maxOffset, 1 - base) }
}

/** Where the marker is with the keys' push added (see minigames/keyPush/keyPush.ts), kept on the bar. This is drawn and judged. */
export function steeredMarker(base: number, pushOffset: number): number {
  return clamp(base + pushOffset, -1, 1)
}

/** True once the time to stop the marker has run out. */
export function sliderTimeUp(elapsedMs: number, limitMs: number): boolean {
  return elapsedMs >= limitMs
}

/** Where to draw the marker along the bar, as a CSS left percent: -1 is "0%", 0 is "50%", 1 is "100%". */
export function markerPlacement(position: number): string {
  return `${Math.round((50 + position * 50) * 100) / 100}%`
}

/** The zones with a normal weapon, for drawing the bar when no others are given. */
const NORMAL_ZONES: StrikeZones = { greenHalfWidth: GREEN_HALF_WIDTH, yellowHalfWidth: YELLOW_HALF_WIDTH }

/**
 * The bar's colours as one CSS gradient, from the zone widths (the attacker's, from
 * strikeZonesFor in battle/strikeAttempt.ts; the config's normal ones if left out):
 * red, yellow, green, yellow, red, with hard edges between them (two colour stops at the same place).
 */
export function barGradient(zones: StrikeZones = NORMAL_ZONES): string {
  const red = 'var(--strike-red)'
  const yellow = 'var(--strike-yellow)'
  const green = 'var(--strike-green)'
  const yellowFrom = percentFromMiddle(-zones.yellowHalfWidth)
  const greenFrom = percentFromMiddle(-zones.greenHalfWidth)
  const greenTo = percentFromMiddle(zones.greenHalfWidth)
  const yellowTo = percentFromMiddle(zones.yellowHalfWidth)
  const stops = [
    `${red} 0%`, `${red} ${yellowFrom}%`,
    `${yellow} ${yellowFrom}%`, `${yellow} ${greenFrom}%`,
    `${green} ${greenFrom}%`, `${green} ${greenTo}%`,
    `${yellow} ${greenTo}%`, `${yellow} ${yellowTo}%`,
    `${red} ${yellowTo}%`, `${red} 100%`,
  ]
  return `linear-gradient(to right, ${stops.join(', ')})`
}

/** A place on the bar (-1 to 1) as a percent across it (0 to 100). */
function percentFromMiddle(position: number): number {
  return 50 + position * 50
}

function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value))
}
