/** The Fae talents' words (see talentText.ts): scene actions, log lines and the info popup's lines. */
import { describe, expect, it } from 'vitest'
import { makeTestUnit } from '../../../../battle/tests/testUnit'
import { statusEffectLines } from '../../../../battle/descriptions/statusLines'
import { faeStatusLines, talentAction, talentLogLine, talentOfAction } from '../talentText'

const vairess = makeTestUnit({ name: 'Vairess' })

describe('talent words', () => {
  it('names the scene action after the talent, and reads it back', () => {
    expect(talentAction('fairydust')).toBe('uses Fairydust')
    expect(talentOfAction('uses Fae trick')).toBe('faeTrick')
    expect(talentOfAction('attacks')).toBeUndefined()
  })

  it('logs who Fairydust caught, or that it caught nobody', () => {
    expect(talentLogLine(vairess, 'fairydust', ['Brute', 'Bandit'])).toBe('Vairess scatters Fairydust over Brute, Bandit.')
    expect(talentLogLine(vairess, 'fairydust', [])).toContain('nobody')
    expect(talentLogLine(vairess, 'blink', [])).toBe('Vairess blinks away.')
  })

  it('shows each Fae effect with its turns left in the info popup', () => {
    const all = { ...vairess, dustedTurns: 1, sparkleTurns: 2, faeTrickTurns: 9 }
    expect(faeStatusLines(all).map((line) => line.label)).toEqual(['Fairydust', 'Sparkleshield', 'Fae trick'])
    expect(faeStatusLines(all)[0].value).toBe('50% more misses, 1 turn left')
    expect(statusEffectLines(all).map((line) => line.label)).toContain('Fae trick')
    expect(faeStatusLines(vairess)).toEqual([])
  })
})
