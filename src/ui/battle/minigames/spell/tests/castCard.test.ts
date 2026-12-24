import { describe, expect, it } from 'vitest'
import { castActionFor, castAttemptOf, castJudgementOf, castResultText, castStage, castTitle, needsCastingGame, RAN_OUT_MISS, stoppedTimer, typingFailed } from '../castCard'
import { testBattle, testEnemy, testUnit } from '../../../tests/fixtures'

describe('the attempt sent to the rules', () => {
  it('a typing slip or running out of time fizzles with the hand never stopped', () => {
    expect(typingFailed(4.2, true)).toEqual({ typingSeconds: 4.2, timerMiss: 0.5, mistyped: true })
    expect(typingFailed(21, false)).toEqual({ typingSeconds: 21, timerMiss: 0.5, mistyped: false })
  })

  it('a stopped timer sends the typing time and the miss', () => {
    expect(stoppedTimer(5, 0.02)).toEqual({ typingSeconds: 5, timerMiss: 0.02, mistyped: false })
  })
})

describe('castResultText', () => {
  it('says the power, or that the spell fizzled', () => {
    expect(castResultText({ fizzled: false, power: 1.2 })).toBe('Power ×1.20')
    expect(castResultText({ fizzled: true, power: 0 })).toBe('Fizzled!')
  })
})

describe('castStage', () => {
  const mage = testUnit({ id: 'a1', spells: ['firebolt', 'fireball', 'haste'], mp: 20, maxMp: 20 })
  const skeleton = testEnemy({ tile: { x: 2, y: 0 } })
  const battle = testBattle([mage, skeleton], { map: { cols: 8, rows: 6, walls: [], lakes: [{ x: 2, y: 0 }], forests: [] } })

  it('puts the one target on the right, over its ground', () => {
    const stage = castStage(battle, { unit: 'a1', spell: 'firebolt', target: 'e1' })
    expect(stage.targets.map((unit) => unit.id)).toEqual(['e1'])
    expect(stage.terrain).toBe('lake')
  })

  it('puts nobody on the right when the caster casts on themselves', () => {
    expect(castStage(battle, { unit: 'a1', spell: 'haste', target: 'a1' }).targets).toEqual([])
  })

  it('puts everyone an aimed spell would hit on the right, over the first one’s ground', () => {
    const stage = castStage(battle, { unit: 'a1', spell: 'fireball', at: { x: 2, y: 1 } })
    expect(stage.targets.map((unit) => unit.id)).toEqual(['e1'])
    expect(stage.terrain).toBe('lake')
  })

  it('uses the aimed tile’s ground when the spell hits nobody (an Ice Wall)', () => {
    const stage = castStage(battle, { unit: 'a1', spell: 'ice-wall', at: { x: 5, y: 4 } })
    expect(stage.targets).toEqual([])
    expect(stage.terrain).toBe('plains')
  })
})

describe('needsCastingGame', () => {
  it('is true for spells, and false for a normal attack and for miracles', () => {
    expect(needsCastingGame('firebolt')).toBe(true)
    expect(needsCastingGame('ice-wall')).toBe(true)
    expect(needsCastingGame('attack')).toBe(false)
    expect(needsCastingGame('heal')).toBe(false)
  })
})

describe('castActionFor', () => {
  const attempt = stoppedTimer(5, 0)

  it('casts on the unit, or at the tile, with the attempt', () => {
    expect(castActionFor({ unit: 'a1', spell: 'firebolt', target: 'e1' }, attempt)).toEqual({ type: 'castSpell', unit: 'a1', spell: 'firebolt', target: 'e1', attempt })
    expect(castActionFor({ unit: 'a1', spell: 'fireball', at: { x: 2, y: 1 } }, attempt)).toEqual({ type: 'castSpellAt', unit: 'a1', spell: 'fireball', at: { x: 2, y: 1 }, attempt })
  })
})

describe('castTitle', () => {
  it('names the caster and the spell', () => {
    expect(castTitle(testUnit({ name: 'Mira' }), 'fireball')).toBe('Mira casts Fireball')
  })
})

describe('the game\u2019s steps', () => {
  const attempt = stoppedTimer(5, 0.02)
  const judgement = { fizzled: false, power: 1.3 }

  it('has no result while typing or timing', () => {
    expect(castJudgementOf({ kind: 'typing' })).toBeNull()
    expect(castAttemptOf({ kind: 'timer', typingSeconds: 4 })).toBeNull()
  })

  it('gives the result and the attempt to send once it is over', () => {
    expect(castJudgementOf({ kind: 'result', attempt, judgement })).toBe(judgement)
    expect(castAttemptOf({ kind: 'result', attempt, judgement })).toBe(attempt)
  })

  it('counts a hand that ran out as stopped on the far side of the circle', () => {
    expect(RAN_OUT_MISS).toBe(0.5)
  })
})
