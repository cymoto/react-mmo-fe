/**
 * Which sprites a fight card's effect layer (SceneEffect.tsx) plays, where and
 * when: the launch flash, the main effect for each target and each burst,
 * worked out from the scene's effect plan and where the fighters stand
 * (effectSpots.ts). How each one moves is in effectKeyframes.ts. Nothing here
 * touches the page, so all of it can be tested.
 */
import type { EffectId, EffectPlan } from '../../../battle/scenes/sceneEffects'
import { DODGE_OVERSHOOT, EFFECTS } from '../../../config/effects'
import { past, type Point, type Spots } from './effectSpots'
import { knownEffect, SLIP_AWAY_EFFECT_NAME } from '../../../uniqueHeroes/combat/talents/talentEffects'

/** One sprite to play: which sheet, where, when and how. */
export interface SpritePlay {
  key: string
  effect: EffectId
  /** Points it moves through (one point: it stays put). */
  path: Point[]
  delayMs: number
  durationMs: number
  /** True to loop the frames while it moves; false to play them once over its time. */
  loop: boolean
  /** Fade out at the end (a dodged shot flying on past). */
  fade?: boolean
  /** Lobbed: tilts up at the start and down at the end. */
  arc?: boolean
  /** Flies right to left, so it's flipped to face the way it goes. */
  mirrored?: boolean
  /** A beam: stretched from the first point to the second. */
  beam?: boolean
}


/**
 * Every sprite the plan needs: the launch flash, the main effect for each target, and each burst.
 * `time` is the fight speed setting's multiplier (1 at normal speed); every time is scaled by it.
 */
export const playsFor = (plan: EffectPlan, spots: Spots, time: number): SpritePlay[] => {
  const at = (ms: number) => ms * time
  const plays: SpritePlay[] = []
  if (plan.launch) plays.push(onSpot('launch', plan.launch, spots.launch, at(plan.startMs), at(EFFECTS[plan.launch].ms)))
  if (plan.motion === 'self') plays.push(onSpot('self', plan.effect, spots.actor, at(plan.startMs), at(plan.endMs - plan.startMs)))
  plan.targets.forEach((target, i) => {
    const spot = spots.targets[i]
    // A target with no fighter on the card (it wasn't measured) gets nothing.
    if (!spot) return
    const main = mainPlay(plan, spots, spot, target.dodged, at)
    if (main) plays.push({ ...main, key: `main-${i}` })
    if (plan.burst && !target.dodged) plays.push(onSpot(`burst-${i}`, plan.burst, spot, at(plan.arriveMs), at(plan.burstMs)))
    const sparkle = target.slippedAway ? slipAwaySparkle(`sparkle-${i}`, spot, at(plan.arriveMs), time) : null
    if (sparkle) plays.push(sparkle)
  })
  return plays
}

/**
 * Vairess's Fae trick turned a lethal hit into a dodge: its shimmer sparkles on her as the hit arrives
 * (see uniqueHeroes/combat/talents/talentEffects.ts). Null until that effect's sheet is listed.
 */
const slipAwaySparkle = (key: string, spot: Point, delayMs: number, time: number): SpritePlay | null => {
  const effect = knownEffect(SLIP_AWAY_EFFECT_NAME)
  return effect ? onSpot(key, effect, spot, delayMs, EFFECTS[effect].ms * time) : null
}

/** The main effect for one target, moving the way the plan says. Null when nothing goes to it. */
export const mainPlay = (plan: EffectPlan, spots: Spots, spot: Point, dodged: boolean, at: (ms: number) => number): SpritePlay | null => {
  const base = { key: '', effect: plan.effect, delayMs: at(plan.startMs) }
  switch (plan.motion) {
    case 'travel':
      // A dodged shot keeps going past the target and fades out.
      return dodged
        ? { ...base, path: [spots.launch, past(spots.launch, spot)], durationMs: at(plan.travelMs * (1 + DODGE_OVERSHOOT)), loop: true, fade: true, arc: plan.arc }
        : { ...base, path: [spots.launch, spot], durationMs: at(plan.travelMs), loop: true, arc: plan.arc }
    case 'return':
      return { ...base, path: [spot, spots.actor], durationMs: at(plan.travelMs), loop: true, mirrored: true }
    case 'beam':
      return { ...base, path: [spots.launch, dodged ? past(spots.launch, spot) : spot], durationMs: at(plan.travelMs), loop: true, beam: true }
    case 'land':
      // Nothing lands on someone who dodged.
      return dodged ? null : { ...base, path: [spot], durationMs: at(plan.endMs - plan.startMs), loop: false }
    case 'self':
      // Played once on the one acting, in playsFor.
      return null
  }
}

/** A sprite that plays its frames once on one spot. */
export const onSpot = (key: string, effect: EffectId, spot: Point, delayMs: number, durationMs: number): SpritePlay => {
  return { key, effect, path: [spot], delayMs, durationMs, loop: false }
}
