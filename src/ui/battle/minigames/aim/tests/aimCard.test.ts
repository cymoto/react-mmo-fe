import { describe, expect, it } from 'vitest'
import { HIT_RADIUS } from '../../../../../config/aimingGame'
import { afterShot, aimAttemptOf, aimJudgementOf, aimResultText, aimTitle, firedAt, needsAimingGame, notFired, RETRY_TEXT, shotActionFor } from '../aimCard'
import { testEnemy, testUnit } from '../../../tests/fixtures'

const archer = testUnit({ attackRange: 2 })
const swordsman = testUnit({ attackRange: 1 })

describe('needsAimingGame', () => {
  it('is true for a normal attack with a ranged weapon', () => {
    expect(needsAimingGame(archer, 'attack')).toBe(true)
  })

  it('is true for the default captain’s pistol shot, though his sword is melee', () => {
    expect(needsAimingGame(swordsman, 'pistol')).toBe(true)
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

  it('makes the pistol command for the default captain’s pistol shot', () => {
    expect(shotActionFor({ unit: 'a1', target: 'e1', pistol: true }, { offCentre: 0.1 })).toEqual({ type: 'shootPistol', unit: 'a1', target: 'e1', aim: { offCentre: 0.1 } })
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
    expect(aimJudgementOf({ kind: 'aiming', second: false })).toBeNull()
    expect(aimAttemptOf({ kind: 'aiming', second: false })).toBeNull()
  })

  it('gives the result and the aim to send once the shot is fired or time ran out', () => {
    expect(aimJudgementOf({ kind: 'result', aim, judgement })).toBe(judgement)
    expect(aimAttemptOf({ kind: 'result', aim, judgement })).toBe(aim)
  })
})

describe('the second shot', () => {
  it('a first shot that misses gives a second try; anything else is the result', () => {
    const miss = { missed: true, power: 0 }
    const hit = { missed: false, power: 1 }
    expect(afterShot(false, notFired(), miss)).toEqual({ kind: 'retry' })
    expect(afterShot(true, notFired(true), miss)).toEqual({ kind: 'result', aim: notFired(true), judgement: miss })
    expect(afterShot(false, { offCentre: 0 }, hit)).toEqual({ kind: 'result', aim: { offCentre: 0 }, judgement: hit })
    expect(aimJudgementOf({ kind: 'retry' })).toBeNull()
    expect(RETRY_TEXT).toMatch(/one more shot/i)
  })

  it('marks the second shot and a shot into the tree on the aim sent', () => {
    expect(firedAt({ x: 0, y: 0 }, true, false)).toEqual({ offCentre: 0, second: true })
    expect(firedAt({ x: 0, y: 0 }, false, true)).toEqual({ offCentre: 0, hitTree: true })
    expect(notFired(true)).toMatchObject({ second: true })
  })

  it('says when the tree took the shot', () => {
    expect(aimResultText({ missed: true, power: 0, tree: true })).toBe('Hit the tree!')
  })
})
