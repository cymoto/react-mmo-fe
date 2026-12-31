/**
 * Fae talent cooldowns (see talentWaits.ts): using a talent starts its own wait, counted in her turns
 * with the turn she uses it as turn 1, so a 6-turn cooldown used on turn 1 is back on turn 7.
 */
import { describe, expect, it } from 'vitest'
import { FAE_TALENTS } from '../../../../config/faeTalents'
import { makeTestUnit } from '../../../../battle/tests/testUnit'
import { countDownTalentWaits, isTalentReady, startTalentWait, talentTurnsToWait } from '../talentWaits'
import { hasTalents, talentsOf } from '../../uniqueHeroUnit'

const vairess = makeTestUnit({ id: 'v', name: 'Vairess', talents: ['fairydust', 'sparkleshield', 'blink', 'faeTrick'] })

describe('her talents', () => {
  it('are the ones on her battle unit, and an ordinary unit has none', () => {
    expect(talentsOf(vairess)).toEqual(['fairydust', 'sparkleshield', 'blink', 'faeTrick'])
    expect(hasTalents(vairess)).toBe(true)
    expect(talentsOf(makeTestUnit())).toEqual([])
    expect(hasTalents(makeTestUnit())).toBe(false)
  })

  it('are all ready at the start, and only the ones she has', () => {
    expect(isTalentReady(vairess, 'blink')).toBe(true)
    expect(isTalentReady(makeTestUnit(), 'blink')).toBe(false)
  })
})

describe('a cooldown', () => {
  it('starts at the talent’s cooldown, only for that talent', () => {
    const used = startTalentWait(vairess, 'blink')
    expect(talentTurnsToWait(used, 'blink')).toBe(FAE_TALENTS.blink.cooldownTurns)
    expect(isTalentReady(used, 'blink')).toBe(false)
    expect(isTalentReady(used, 'fairydust')).toBe(true)
  })

  it('goes down one each turn and is ready again after its cooldown (used on turn 1, back on turn 1 + cooldown)', () => {
    let unit = startTalentWait(vairess, 'fairydust')
    for (let turn = 2; turn <= FAE_TALENTS.fairydust.cooldownTurns; turn++) {
      unit = countDownTalentWaits(unit)
      expect(isTalentReady(unit, 'fairydust')).toBe(false)
    }
    unit = countDownTalentWaits(unit)
    expect(isTalentReady(unit, 'fairydust')).toBe(true)
    expect(unit.talentWaits).toBeUndefined()
  })

  it('counts each talent down on its own', () => {
    const unit = countDownTalentWaits({ ...vairess, talentWaits: { blink: 1, faeTrick: 5 } })
    expect(unit.talentWaits).toEqual({ faeTrick: 4 })
  })

  it('leaves a unit without waits as it is', () => {
    expect(countDownTalentWaits(vairess)).toBe(vairess)
  })
})
