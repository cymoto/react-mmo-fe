/**
 * Which little animation a fight card plays for Vairess's Fae talents (see battle/scenes/sceneEffects.ts):
 * a dust cloud on each enemy Fairydust covers, a shield bubble for Sparkleshield, a pop out and back in
 * for Blink and a shimmer for Fae trick (on herself), and that shimmer again as a sparkle when her Fae
 * trick turns a lethal hit into a dodge. The sheets are listed in src/config/effects.ts
 * (`FAE_TALENT_EFFECTS`, drawn by scripts/sprites/effects/).
 *
 * Pure: no React, no timers.
 */
import { FAE_TALENT_EFFECTS, type EffectId, type EffectUse } from '../../../config/effects'
import { talentOfAction } from './talentText'

/** The effect played as a sparkle on Vairess when her Fae trick saves her (the trick's own shimmer). */
export const SLIP_AWAY_EFFECT: EffectId = FAE_TALENT_EFFECTS.faeTrick.effect

/**
 * The effect for a talent's scene action ("uses Fairydust"): Fairydust lands on each enemy it covers,
 * the others play on herself. Undefined for any other action.
 */
export const talentEffectUse = (action: string): EffectUse | undefined => {
  const talent = talentOfAction(action)
  if (!talent) return undefined
  return { effect: FAE_TALENT_EFFECTS[talent].effect, motion: talent === 'fairydust' ? 'land' : 'self' }
}
