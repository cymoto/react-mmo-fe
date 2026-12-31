/** The fight card's effects for the Fae talents (see talentEffects.ts). */
import { describe, expect, it } from 'vitest'
import { knownEffect, talentEffectUse } from '../talentEffects'

describe('talent effects', () => {
  it('only plays effects the effects config lists', () => {
    expect(knownEffect('slash')).toBe('slash')
    expect(knownEffect('no-such-effect')).toBeNull()
  })

  it('plays nothing for an action that is no talent', () => {
    expect(talentEffectUse('attacks')).toBeUndefined()
    expect(talentEffectUse('uses Something else')).toBeUndefined()
  })

  it('lands Fairydust on the enemies and plays the others on herself, once their sheets are listed', () => {
    const dust = talentEffectUse('uses Fairydust')
    if (knownEffect('fairydust')) expect(dust).toEqual({ effect: 'fairydust', motion: 'land' })
    else expect(dust).toBeUndefined()
    const shield = talentEffectUse('uses Sparkleshield')
    if (knownEffect('sparkleshield')) expect(shield).toEqual({ effect: 'sparkleshield', motion: 'self' })
    else expect(shield).toBeUndefined()
  })
})
