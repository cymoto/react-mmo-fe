import { describe, expect, it } from 'vitest'
import { GREEN_HALF_WIDTH, RED_POWER } from '../../../../../config/strikeGame'
import { judgeStrike } from '../../../../../battle/minigames/strikeAttempt'
import { needsStrikeGame, notStopped, stoppedAt, strikeActionFor, strikeResultText, strikeTitle } from '../strikeCard'
import { testEnemy, testUnit } from '../../../tests/fixtures'

const swordsman = testUnit({ attackRange: 1 })
const archer = testUnit({ attackRange: 2 })

describe('needsStrikeGame', () => {
  it('is true for a normal attack with a melee weapon', () => {
    expect(needsStrikeGame(swordsman, 'attack')).toBe(true)
  })

  it('is false for a ranged attack (the aiming game) and for spells (the casting game)', () => {
    expect(needsStrikeGame(archer, 'attack')).toBe(false)
    expect(needsStrikeGame(swordsman, 'heal')).toBe(false)
  })
})

describe('the strike sent to the rules', () => {
  it('sends where the marker stopped', () => {
    expect(stoppedAt(0.1)).toEqual({ position: 0.1 })
  })

  it('sends a strike never stopped as the very end of the bar: a red, weak hit', () => {
    expect(judgeStrike(swordsman, notStopped()).power).toBe(RED_POWER)
  })

  it('makes the attack command with the strike on it', () => {
    expect(strikeActionFor({ unit: 'a1', target: 'e1' }, { position: 0 })).toEqual({ type: 'attackUnit', unit: 'a1', target: 'e1', strike: { position: 0 } })
  })
})

describe('what the card says', () => {
  it('says how the strike went for each zone', () => {
    expect(strikeResultText(judgeStrike(swordsman, stoppedAt(0)))).toBe('Great hit!')
    expect(strikeResultText(judgeStrike(swordsman, stoppedAt(GREEN_HALF_WIDTH + 0.05)))).toBe('Solid hit')
    expect(strikeResultText(judgeStrike(swordsman, notStopped()))).toBe('Weak hit...')
  })

  it('names who swings at whom', () => {
    expect(strikeTitle(testUnit({ name: 'Bram' }), testEnemy({ name: 'Skeleton' }))).toBe('Bram swings at Skeleton')
  })
})
