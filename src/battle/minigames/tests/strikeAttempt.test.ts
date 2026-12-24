import { describe, expect, it } from 'vitest'
import { GREEN_HALF_WIDTH, GREEN_POWER, RED_POWER, STRIKE_DIFFICULTIES, YELLOW_HALF_WIDTH, YELLOW_POWER } from '../../../config/strikeGame'
import { troopUnit } from '../../garrison/troops'
import { judgeStrike, needsStrike, strikeDifficultyOf, strikeZoneAt, strikeZonesFor } from '../strikeAttempt'
import { makeTestUnit } from '../../tests/testUnit'

const swordsman = makeTestUnit({ attackRange: 1 })
const archer = makeTestUnit({ attackRange: 2 })
const enemySwordsman = makeTestUnit({ side: 'enemy', attackRange: 1 })

describe('needsStrike', () => {
  it('is true for an adventurer whose attack reaches only the next tile (a melee weapon)', () => {
    expect(needsStrike(swordsman)).toBe(true)
  })

  it('is false for a ranged attack (that is the aiming game) and for enemies', () => {
    expect(needsStrike(archer)).toBe(false)
    expect(needsStrike(enemySwordsman)).toBe(false)
  })
})

describe('strikeZoneAt', () => {
  it('is green in the middle, yellow either side, red at the ends', () => {
    expect(strikeZoneAt(0)).toBe('green')
    expect(strikeZoneAt(GREEN_HALF_WIDTH)).toBe('green')
    expect(strikeZoneAt(-GREEN_HALF_WIDTH)).toBe('green')
    expect(strikeZoneAt(GREEN_HALF_WIDTH + 0.01)).toBe('yellow')
    expect(strikeZoneAt(-YELLOW_HALF_WIDTH)).toBe('yellow')
    expect(strikeZoneAt(YELLOW_HALF_WIDTH + 0.01)).toBe('red')
    expect(strikeZoneAt(-1)).toBe('red')
  })
})

describe('judgeStrike', () => {
  it('counts a missing strike (old callers, anyone without the strike game) as a plain hit at 1x', () => {
    expect(judgeStrike(swordsman, undefined)).toEqual({ zone: null, power: 1 })
    expect(judgeStrike(swordsman, null)).toEqual({ zone: null, power: 1 })
    expect(judgeStrike(swordsman, 'perfect')).toEqual({ zone: null, power: 1 })
  })

  it('gives the most power in the green, middling in the yellow and very little in the red', () => {
    expect(judgeStrike(swordsman, { position: 0.1 })).toEqual({ zone: 'green', power: GREEN_POWER })
    expect(judgeStrike(swordsman, { position: -0.4 })).toEqual({ zone: 'yellow', power: YELLOW_POWER })
    expect(judgeStrike(swordsman, { position: 0.9 })).toEqual({ zone: 'red', power: RED_POWER })
    expect(GREEN_POWER).toBeGreaterThan(YELLOW_POWER)
    expect(YELLOW_POWER).toBeGreaterThan(RED_POWER)
  })

  it('counts a position that makes no sense (not a number, off the bar) as red, since a command can come from anywhere', () => {
    expect(judgeStrike(swordsman, { position: 'middle' })).toEqual({ zone: 'red', power: RED_POWER })
    expect(judgeStrike(swordsman, { position: Number.NaN })).toEqual({ zone: 'red', power: RED_POWER })
    expect(judgeStrike(swordsman, { position: 5 })).toEqual({ zone: 'red', power: RED_POWER })
    expect(judgeStrike(swordsman, {})).toEqual({ zone: 'red', power: RED_POWER })
  })

  it('ignores a strike sent with a ranged attack or for an enemy: they hit as before', () => {
    expect(judgeStrike(archer, { position: 0.9 })).toEqual({ zone: null, power: 1 })
    expect(judgeStrike(enemySwordsman, { position: 0.9 })).toEqual({ zone: null, power: 1 })
  })
})

describe('strike edge cases', () => {
  it('counts the very edge of each zone as that zone', () => {
    expect(strikeZoneAt(YELLOW_HALF_WIDTH)).toBe('yellow')
    expect(strikeZoneAt(1)).toBe('red')
  })

  it('counts an endless place, either way, as red', () => {
    expect(judgeStrike(swordsman, { position: Infinity })).toEqual({ zone: 'red', power: RED_POWER })
    expect(judgeStrike(swordsman, { position: -Infinity })).toEqual({ zone: 'red', power: RED_POWER })
  })

  it('sends any attack that reaches further than the next tile to the aiming game, not the strike game', () => {
    const reachy = makeTestUnit({ attackRange: 2, minAttackRange: 1 })
    expect(needsStrike(reachy)).toBe(false)
  })
})

describe('strike difficulty: some weapons make the strike game harder', () => {
  const hammerer = makeTestUnit({ attackRange: 1, weapon: 'great-hammer' })

  it('is normal for every weapon that doesn’t say otherwise, bare hands, and units from older saves', () => {
    expect(strikeDifficultyOf(makeTestUnit({ weapon: 'short-sword' }))).toBe(STRIKE_DIFFICULTIES.normal)
    expect(strikeDifficultyOf(makeTestUnit({ weapon: 'great-axe' }))).toBe(STRIKE_DIFFICULTIES.normal)
    expect(strikeDifficultyOf(makeTestUnit({ weapon: null }))).toBe(STRIKE_DIFFICULTIES.normal)
    expect(strikeDifficultyOf({ ...makeTestUnit(), weapon: undefined as never })).toBe(STRIKE_DIFFICULTIES.normal)
    expect(strikeDifficultyOf({ ...makeTestUnit(), weapon: 'laser-sword' as never })).toBe(STRIKE_DIFFICULTIES.normal)
  })

  it('the pirate mercenary troop plays the hammer’s brutal strike game too', () => {
    const pirate = troopUnit('pirate', 1, 'troop-pirate-1', { x: 0, y: 0 })
    expect(needsStrike(pirate)).toBe(true)
    expect(strikeDifficultyOf(pirate)).toBe(STRIKE_DIFFICULTIES.brutal)
  })

  it('normal keeps today’s zones exactly', () => {
    expect(strikeZonesFor(swordsman)).toEqual({ greenHalfWidth: GREEN_HALF_WIDTH, yellowHalfWidth: YELLOW_HALF_WIDTH })
    expect(STRIKE_DIFFICULTIES.normal).toMatchObject({ greenScale: 1, yellowScale: 1, speedScale: 1, jitterScale: 1 })
  })

  it('a great hammer has narrower green and yellow zones, so a spot that is green for a sword is only yellow for it', () => {
    const zones = strikeZonesFor(hammerer)
    expect(zones.greenHalfWidth).toBeLessThan(GREEN_HALF_WIDTH)
    expect(zones.yellowHalfWidth).toBeLessThan(YELLOW_HALF_WIDTH)
    expect(zones.greenHalfWidth).toBeGreaterThan(0)
    const justInsideSwordGreen = GREEN_HALF_WIDTH - 0.01
    expect(judgeStrike(swordsman, { position: justInsideSwordGreen }).zone).toBe('green')
    expect(judgeStrike(hammerer, { position: justInsideSwordGreen }).zone).toBe('yellow')
    expect(judgeStrike(hammerer, { position: 0 })).toEqual({ zone: 'green', power: GREEN_POWER })
  })

  it('strikeZoneAt takes a unit’s zones, and uses the normal ones when none are given', () => {
    const narrow = { greenHalfWidth: 0.05, yellowHalfWidth: 0.3 }
    expect(strikeZoneAt(0.1, narrow)).toBe('yellow')
    expect(strikeZoneAt(0.4, narrow)).toBe('red')
    expect(strikeZoneAt(0.1)).toBe('green')
  })
})
