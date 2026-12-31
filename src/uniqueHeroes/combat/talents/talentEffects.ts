/**
 * Which little animation a fight card plays for Vairess's Fae talents (see battle/scenes/sceneEffects.ts):
 * a dust cloud on each enemy Fairydust covers, a shield bubble for Sparkleshield, a pop for Blink and a
 * shimmer for Fae trick (on herself), and that shimmer again as a sparkle when her Fae trick turns a
 * lethal hit into a dodge. The sheets are named like the talents (public/art/sprites/effects/<name>.png,
 * drawn by scripts/sprites/effects/); until a sheet is listed in src/config/effects.ts nothing plays.
 *
 * Pure: no React, no timers.
 */
import type { FaeTalentId } from '../../../config/faeTalents'
import { EFFECT_IDS, type EffectId, type EffectUse } from '../../../config/effects'
import { talentOfAction } from './talentText'

/** Each talent's effect sheet name (n's effects: a dust cloud, a shield bubble, a pop out and in, a shimmer). */
const TALENT_EFFECT_NAMES: Record<FaeTalentId, string> = {
  fairydust: 'fairydust',
  sparkleshield: 'sparkleshield',
  blink: 'blink',
  faeTrick: 'faeTrick',
}

/** The effect played as a sparkle on Vairess when her Fae trick saves her (the trick's own shimmer). */
export const SLIP_AWAY_EFFECT_NAME = TALENT_EFFECT_NAMES.faeTrick

/** The effect with this name, if the effects config lists it; null otherwise (then nothing is played). */
export const knownEffect = (name: string): EffectId | null => {
  return (EFFECT_IDS as readonly string[]).includes(name) ? (name as EffectId) : null
}

/**
 * The effect for a talent's scene action ("uses Fairydust"): Fairydust lands on each enemy it covers,
 * the others play on herself. Undefined for any other action, or a talent whose sheet isn't listed yet.
 */
export const talentEffectUse = (action: string): EffectUse | undefined => {
  const talent = talentOfAction(action)
  const effect = talent ? knownEffect(TALENT_EFFECT_NAMES[talent]) : null
  if (!talent || !effect) return undefined
  return { effect, motion: talent === 'fairydust' ? 'land' : 'self' }
}
