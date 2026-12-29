/**
 * The plain logic of the parry as quick-time beats (ParryPrompt.tsx and the
 * ParryCard in FightCard.tsx draw it). Each beat goes:
 *   1. wind-up: the attacker jumps in and swings, no arrow shown yet;
 *   2. the swing lands: ONE arrow shows, and its short window opens;
 *   3. a right press starts the next beat; a wrong press, or the window
 *      closing, ends the game.
 *
 * The beat is plain data ({ pressed, showing }), and every change makes a new
 * one, so these functions are easy to test and React re-draws on each change.
 * The rules (battle/parry.ts) still judge the final answer: the keys pressed.
 */
import type { ParryArrow } from '../../../../battle/attacks/parry'
import { PARRY_ARROW_SECONDS, PARRY_MIN_ARROW_SECONDS } from '../../../../config/combat'
import { isAnswerReady } from './parryKeys'

/** Where the arrow game is: the arrows pressed so far, and whether this beat's arrow is showing. */
export interface ParryBeat {
  pressed: ParryArrow[]
  /** False during the attacker's wind-up, true once its arrow is up and can be pressed. */
  showing: boolean
}

/** How one arrow's slot looks: pressed already, the one to press now, or not shown (yet). */
export type SlotLook = 'done' | 'current' | 'hidden'

/** The first beat: nothing pressed, the attacker winding up. */
export const firstBeat = (): ParryBeat => {
  return { pressed: [], showing: false }
}

/** The swing lands: this beat's arrow shows. */
export const showArrow = (beat: ParryBeat): ParryBeat => {
  return { ...beat, showing: true }
}

/** The arrow to press right now, or undefined while none is showing. */
export const shownArrow = (arrows: readonly ParryArrow[], beat: ParryBeat): ParryArrow | undefined => {
  return beat.showing ? arrows[beat.pressed.length] : undefined
}

/** A press: counts only while an arrow is showing, then the next beat winds up. */
export const pressArrow = (beat: ParryBeat, arrow: ParryArrow): ParryBeat => {
  if (!beat.showing) return beat
  return { pressed: [...beat.pressed, arrow], showing: false }
}

/** The keys to send once the game is over (every arrow pressed, or a wrong one), or null while it goes on. */
export const finishedAnswer = (arrows: readonly ParryArrow[], beat: ParryBeat): ParryArrow[] | null => {
  if (beat.pressed.length === 0) return null
  return isAnswerReady([...arrows], beat.pressed) ? beat.pressed : null
}

/** How each arrow's slot looks: the pressed ones marked done, the showing one current, the rest hidden. */
export const slotLooks = (arrows: readonly ParryArrow[], beat: ParryBeat): SlotLook[] => {
  return arrows.map((_, index) => {
    if (index < beat.pressed.length) return 'done'
    if (index === beat.pressed.length && beat.showing) return 'current'
    return 'hidden'
  })
}

/**
 * How long one arrow stays up, in milliseconds. `fightTime` is the fight speed
 * setting's stretch (1 normal, 1.5 slow, 0.5 fast; see settings.tsx), but the
 * window never drops below the fair minimum from the config.
 */
export const arrowWindowMs = (fightTime: number): number => {
  return Math.round(Math.max(PARRY_ARROW_SECONDS * fightTime, PARRY_MIN_ARROW_SECONDS) * 1000)
}

/**
 * How many swings have been blocked so far: the arrows pressed right, from the first one on.
 * The fight card raises the shield (ShieldBlock.tsx) each time this goes up.
 */
export const blocksSoFar = (arrows: readonly ParryArrow[], beat: ParryBeat): number => {
  const firstWrong = beat.pressed.findIndex((key, index) => key !== arrows[index])
  return firstWrong === -1 ? beat.pressed.length : firstWrong
}
