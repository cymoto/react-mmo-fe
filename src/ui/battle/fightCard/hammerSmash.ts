/**
 * The great hammer's smash on a fight card: when it plays, how long it takes,
 * and the keyframes that move it. (The numbers are in src/config/hammerSmash.ts.)
 *
 * Every other attack hops at the target (the fight-jump CSS animation). A
 * smash instead leans the hero back for a long windup, holds at the top, then
 * drops fast and lands with a shake. Because its timings come from the config
 * file, it's played with the Web Animations API (element.animate, the
 * JavaScript twin of a CSS @keyframes animation) instead of fixed CSS; see
 * useHammerSmash.ts. This file only works the keyframes out, so it's easy to test.
 *
 * A keyframe here is a plain object: `offset` is how far through the
 * animation it is (0 = the start, 1 = the end), and `easing` is how the
 * motion speeds up or slows down on the way to the next keyframe.
 */
import type { BattleUnit } from '../../../battle/units'
import { SMASH_POSE, SMASH_SHAKE, SMASH_TIMING, SMASH_WEAPONS } from '../../../config/hammerSmash'
import { JUMP_AT_MS, SCENE_MS } from '../../../config/battleTimings'
import { baseIdOf } from '../../../gear/gearTiers'
import { hasClub } from '../../../uniqueHeroes/combat/uniqueHeroUnit'

/** When each beat of the smash starts or ends, in milliseconds from when the card opens (normal fight speed). */
export interface SmashTimes {
  /** The windup is over: the hammer is up at the top. */
  topMs: number
  /** The hold is over: the drop starts. */
  dropMs: number
  /** The hammer lands. */
  impactMs: number
  /** It's lifted off the ground again and the hero starts stepping back. */
  liftMs: number
  /** The hero is back where they started. */
  totalMs: number
  /** How long the card stays up. */
  cardMs: number
}

/** The little the smash needs to know about the one acting: the weapon in its hand (its own, or its outfit's), and which unique hero it is. */
type Wielder = Pick<BattleUnit, 'weapon' | 'outfit' | 'uniqueHeroId'>

/** True when this attack is a smash: a normal attack with a weapon that smashes (the great hammer, or Penelope's spiked club). */
export const playsSmash = (actor: Wielder | undefined, action: string): boolean => {
  return action === 'attacks' && !!actor && smashes(actor)
}

/** True for one whose weapon smashes: Penelope's club (from her kit), or a great hammer in hand or in the outfit. */
const smashes = (actor: Wielder): boolean => {
  if (hasClub(actor)) return true
  const weapon = actor.weapon ?? actor.outfit?.weapon
  return !!weapon && SMASH_WEAPONS.includes(baseIdOf(weapon))
}

/** The smash's beats added up, one after another. */
export const smashTimes = (timing = SMASH_TIMING): SmashTimes => {
  const topMs = timing.windupMs
  const dropMs = topMs + timing.holdMs
  const impactMs = dropMs + timing.smashMs
  const liftMs = impactMs + timing.stayDownMs
  const totalMs = liftMs + timing.recoverMs
  // Long enough for the whole motion, the shake, and the damage number to be read.
  const cardMs = Math.max(totalMs, impactMs + SMASH_SHAKE.ms, impactMs + timing.cardAfterImpactMs)
  return { topMs, dropMs, impactMs, liftMs, totalMs, cardMs }
}

/** When the hit lands (the damage number shows, the effect plays): the impact for a smash, the hop's top for the rest. */
export const hitAtMsFor = (actor: Wielder | undefined, action: string): number => {
  return playsSmash(actor, action) ? smashTimes().impactMs : JUMP_AT_MS
}

/** How long a fight card stays up for this attack (normal fight speed): longer for a smash. */
export const cardMsFor = (actor: Wielder | undefined, action: string): number => {
  return playsSmash(actor, action) ? smashTimes().cardMs : SCENE_MS
}

/**
 * How far through the whole smash `ms` is, from 0 to 1 (a keyframe's offset). With every beat
 * dialled to 0 there's no time to share out, and 0 / 0 isn't a number (element.animate throws on that), so it's 0.
 */
const shareOf = (ms: number, totalMs: number): number => {
  return totalMs > 0 ? ms / totalMs : 0
}

/** A CSS transform: shifted (in % of the fighter's own size) and turned (degrees) round its feet. */
const pose = (shiftX: number, shiftY: number, degrees: number): string => {
  return `translate(${shiftX}%, ${shiftY}%) rotate(${degrees}deg)`
}

/**
 * The hero's whole body (the fighter box): leans back and up for the windup,
 * strains a touch further during the hold, lunges in and tips forward for the
 * drop, stays down, then steps back.
 */
export const smashBodyKeyframes = (times = smashTimes(), look = SMASH_POSE): Keyframe[] => {
  const at = (ms: number) => shareOf(ms, times.totalMs)
  const start = pose(0, 0, 0)
  const planted = pose(look.lungeShift, 0, look.smashDegrees)
  return [
    // Easing out: the lean back starts quickly and settles at the top.
    { offset: 0, transform: start, easing: 'ease-out' },
    { offset: at(times.topMs), transform: pose(look.leanBackShift, look.riseAtTop, look.leanBackDegrees), easing: 'linear' },
    // Easing in: the drop starts slow and ends fast, so it slams down.
    { offset: at(times.dropMs), transform: pose(look.leanBackShift, look.riseAtTop, look.leanBackDegrees + look.strainDegrees), easing: 'ease-in' },
    { offset: at(times.impactMs), transform: planted, easing: 'linear' },
    { offset: at(times.liftMs), transform: planted, easing: 'ease-in-out' },
    { offset: 1, transform: start },
  ]
}

/**
 * The sprite sheet's frames (each layer's background-position-x, see
 * SpriteFigure.tsx): frame 1 for the windup, frame 2 held at the top, frame 3
 * for the drop, frame 4 from the impact on. "step-end" holds each frame until
 * the next keyframe instead of sliding between them.
 */
export const smashFrameKeyframes = (times = smashTimes()): Keyframe[] => {
  const at = (ms: number) => shareOf(ms, times.totalMs)
  const column = (n: number) => `${Number(((n / 3) * 100).toFixed(3))}%`
  return [
    { offset: 0, backgroundPositionX: column(0), easing: 'step-end' },
    { offset: at(times.topMs), backgroundPositionX: column(1), easing: 'step-end' },
    { offset: at(times.dropMs), backgroundPositionX: column(2), easing: 'step-end' },
    { offset: at(times.impactMs), backgroundPositionX: column(3), easing: 'step-end' },
    { offset: 1, backgroundPositionX: column(3) },
  ]
}

/**
 * The card's shake when the hammer lands: jolts back and forth (and a little
 * up and down), each smaller than the last, then still. Played over SMASH_SHAKE.ms.
 */
export const shakeKeyframes = (shake = SMASH_SHAKE): Keyframe[] => {
  const still = { transform: 'translate(0px, 0px)' }
  const jolts = Array.from({ length: shake.jolts }, (_, i) => {
    const size = shake.px * (1 - i / shake.jolts)
    const side = i % 2 === 0 ? 1 : -1
    return { transform: `translate(${round(side * size)}px, ${round((side * size) / 2)}px)` }
  })
  return [still, ...jolts, still]
}

/** Rounded to one decimal place, so the CSS stays short. */
const round = (value: number): number => {
  return Math.round(value * 10) / 10
}
