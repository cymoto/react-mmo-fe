import { describe, expect, it } from 'vitest'
import { HIT_RADIUS } from '../../../config/aimingGame'
import { aimAttemptOf, aimJudgementOf, aimResultText, aimTitle, firedAt, needsAimingGame, notFired, shotActionFor } from '../aimCard'
import { testEnemy, testUnit } from './fixtures'

const archer = testUnit({ attackRange: 2 })
const swordsman = testUnit({ attackRange: 1 })

describe('needsAimingGame', () => {
  it('is true for a normal attack with a ranged weapon', () => {
    expect(needsAimingGame(archer, 'attack')).toBe(true)
  })

  it('is false for a melee attack and for spells (they have the casting game)', () => {
    expect(needsAimingGame(swordsman, 'attack')).toBe(false)
    expect(needsAimingGame(archer, 'firebolt')).toBe(false)
  })
})

describe('the aim sent to the rules', () => {
  it('sends how far from the middle the crosshair was when fired', () => {
    expect(firedAt({ x: 0.3, y: 0.4 }).offCentre).toBeCloseTo(0.5)
  })

  it('sends a shot never fired as far off the target, as a plain number', () => {
    expect(notFired().offCentre).toBeGreaterThan(HIT_RADIUS)
    expect(Number.isFinite(notFired().offCentre)).toBe(true)
  })

  it('makes the attack command with the aim on it', () => {
    expect(shotActionFor({ unit: 'a1', target: 'e1' }, { offCentre: 0.1 })).toEqual({ type: 'attackUnit', unit: 'a1', target: 'e1', aim: { offCentre: 0.1 } })
  })
})

describe('aimResultText', () => {
  it('says missed, bullseye or on target', () => {
    expect(aimResultText({ missed: true, power: 0 })).toBe('Missed!')
    expect(aimResultText({ missed: false, power: 1.2 })).toBe('Bullseye!')
    expect(aimResultText({ missed: false, power: 1 })).toBe('On target!')
  })
})

describe('aimTitle', () => {
  it('names the shooter and the target', () => {
    expect(aimTitle(testUnit({ name: 'Robin' }), testEnemy())).toBe('Robin takes aim at Skeleton')
  })
})

describe('the game\u2019s steps', () => {
  const aim = notFired()
  const judgement = { missed: true, power: 0 }

  it('has no result while aiming', () => {
    expect(aimJudgementOf({ kind: 'aiming' })).toBeNull()
    expect(aimAttemptOf({ kind: 'aiming' })).toBeNull()
  })

  it('gives the result and the aim to send once the shot is fired or time ran out', () => {
    expect(aimJudgementOf({ kind: 'result', aim, judgement })).toBe(judgement)
    expect(aimAttemptOf({ kind: 'result', aim, judgement })).toBe(aim)
  })
})
