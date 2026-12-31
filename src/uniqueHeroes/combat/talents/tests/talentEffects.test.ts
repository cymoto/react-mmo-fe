/** The fight card's effects for the Fae talents (see talentEffects.ts). */
import { describe, expect, it } from 'vitest'
import { EFFECT_IDS } from '../../../../config/effects'
import { SLIP_AWAY_EFFECT, talentEffectUse } from '../talentEffects'

describe('talent effects', () => {
  it('plays nothing for an action that is no talent', () => {
    expect(talentEffectUse('attacks')).toBeUndefined()
    expect(talentEffectUse('uses Something else')).toBeUndefined()
  })

  it('lands Fairydust on the enemies and plays the others on herself', () => {
    expect(talentEffectUse('uses Fairydust')).toEqual({ effect: 'fairydust', motion: 'land' })
    expect(talentEffectUse('uses Sparkleshield')).toEqual({ effect: 'sparkleshield', motion: 'self' })
    expect(talentEffectUse('uses Blink')).toEqual({ effect: 'blink', motion: 'self' })
    expect(talentEffectUse('uses Fae trick')).toEqual({ effect: 'faeTrick', motion: 'self' })
  })

  it('sparkles the Fae trick’s shimmer when it saves her, a sheet the effects config lists', () => {
    expect(SLIP_AWAY_EFFECT).toBe('faeTrick')
    expect(EFFECT_IDS).toContain(SLIP_AWAY_EFFECT)
  })
})
