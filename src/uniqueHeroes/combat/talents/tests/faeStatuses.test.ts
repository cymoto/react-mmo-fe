/**
 * The lasting effects of Vairess's Fae talents on units (see faeStatuses.ts): Fairydust's extra miss
 * roll, Sparkleshield halving her damage, Fae trick turning a lethal hit into a dodge, and all three
 * wearing off a turn at a time.
 */
import { describe, expect, it } from 'vitest'
import { FAE_TALENTS, FAIRYDUST_MISS_CHANCE } from '../../../../config/faeTalents'
import { makeTestUnit } from '../../../../battle/tests/testUnit'
import { fixedDice } from '../../../../battle/tests/testDice'
import {
  dusted,
  dustMisses,
  faeTricked,
  faeTrickSaves,
  hasFaeTrick,
  hasSparkleshield,
  isDusted,
  slippedAway,
  sparkleDamage,
  sparkleshielded,
  wearDownFaeStatuses,
} from '../faeStatuses'

const unit = makeTestUnit({ id: 'v', name: 'Vairess', hp: 10, maxHp: 16 })

describe('Fairydust', () => {
  it('lasts the talent’s turns', () => {
    expect(isDusted(unit)).toBe(false)
    expect(dusted(unit).dustedTurns).toBe(FAE_TALENTS.fairydust.durationTurns)
    expect(isDusted(dusted(unit))).toBe(true)
  })

  it('makes a dusted attacker miss on a roll under the miss chance, and never an undusted one', () => {
    expect(dustMisses(dusted(unit), fixedDice(FAIRYDUST_MISS_CHANCE - 0.01))).toBe(true)
    expect(dustMisses(dusted(unit), fixedDice(FAIRYDUST_MISS_CHANCE))).toBe(false)
    expect(dustMisses(unit, fixedDice(0))).toBe(false)
  })

  it('rolls no dice for an undusted attacker (so nobody else’s rolls change)', () => {
    const dice = fixedDice(0)
    let rolls = 0
    dice.next = () => {
      rolls++
      return 0
    }
    dustMisses(unit, dice)
    expect(rolls).toBe(0)
  })
})

describe('Sparkleshield', () => {
  const shielded = sparkleshielded(unit)

  it('lasts the talent’s turns', () => {
    expect(hasSparkleshield(unit)).toBe(false)
    expect(shielded.sparkleTurns).toBe(FAE_TALENTS.sparkleshield.durationTurns)
  })

  it('halves the damage, rounded down, but at least 1', () => {
    expect(sparkleDamage(shielded, 10)).toBe(5)
    expect(sparkleDamage(shielded, 7)).toBe(3)
    expect(sparkleDamage(shielded, 1)).toBe(1)
  })

  it('leaves no damage as none, and changes nothing without it', () => {
    expect(sparkleDamage(shielded, 0)).toBe(0)
    expect(sparkleDamage(unit, 7)).toBe(7)
  })
})

describe('Fae trick', () => {
  const tricked = faeTricked(unit)

  it('lasts the talent’s turns', () => {
    expect(hasFaeTrick(unit)).toBe(false)
    expect(tricked.faeTrickTurns).toBe(FAE_TALENTS.faeTrick.durationTurns)
  })

  it('saves her from a hit that would bring her to 0 HP, and only then', () => {
    expect(faeTrickSaves(tricked, 10)).toBe(true)
    expect(faeTrickSaves(tricked, 30)).toBe(true)
    expect(faeTrickSaves(tricked, 9)).toBe(false)
    expect(faeTrickSaves(unit, 10)).toBe(false)
  })

  it('ends once it has saved her', () => {
    expect(hasFaeTrick(slippedAway(tricked))).toBe(false)
    expect(slippedAway(tricked).hp).toBe(10)
  })
})

describe('wearing off', () => {
  it('takes a turn off each, and drops each once it reaches 0', () => {
    const all = { ...unit, dustedTurns: 2, sparkleTurns: 1, faeTrickTurns: 3 }
    const [after] = wearDownFaeStatuses([all])
    expect(after).toMatchObject({ dustedTurns: 1, faeTrickTurns: 2 })
    expect('sparkleTurns' in after).toBe(false)
  })

  it('leaves a unit without any as it is', () => {
    expect(wearDownFaeStatuses([unit])[0]).toBe(unit)
  })
})
