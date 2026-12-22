import { describe, expect, it } from 'vitest'
import { aimingInfo, forecastAt, hasAnyUse, keysOf, livingEnemy, targetIds, unitOnTile } from '../battleTargets'
import { testBattle, testEnemy, testUnit } from './fixtures'

const hero = testUnit({ tile: { x: 0, y: 0 } })
const nextTo = testEnemy({ tile: { x: 1, y: 0 } })
const farAway = testEnemy({ id: 'e2', tile: { x: 7, y: 5 } })
const battle = testBattle([hero, nextTo, farAway])

describe('targetIds', () => {
  it('is the enemies a normal attack reaches while the menu is up', () => {
    expect(targetIds(battle, { kind: 'acting', unit: 'a1' }, hero)).toEqual(new Set(['e1']))
  })

  it('is empty with no menu open', () => {
    expect(targetIds(battle, { kind: 'idle' }, hero)).toEqual(new Set())
    expect(targetIds(battle, { kind: 'acting', unit: 'a1' }, undefined)).toEqual(new Set())
  })

  it('is empty when the party is out of the supply the attack uses', () => {
    const archer = testUnit({ ammo: { kind: 'arrows', perAttack: 1 } })
    const noArrows = testBattle([archer, nextTo], { supplies: { gunpowder: 0, arrows: 0, reverence: 0, crystals: 0 } })
    expect(targetIds(noArrows, { kind: 'acting', unit: 'a1' }, archer)).toEqual(new Set())
    expect(hasAnyUse(noArrows, archer, 'attack')).toBe(false)
  })
})

describe('hasAnyUse', () => {
  it('is true when someone is in reach, false when nobody is', () => {
    expect(hasAnyUse(battle, hero, 'attack')).toBe(true)
    expect(hasAnyUse(testBattle([hero, farAway]), hero, 'attack')).toBe(false)
  })
})

describe('forecastAt', () => {
  it('forecasts a hit on a target under the mouse', () => {
    const forecast = forecastAt(battle, { kind: 'acting', unit: 'a1' }, hero, new Set(['e1']), nextTo.tile)
    expect(forecast?.attacker).toBe(hero)
    expect(forecast?.target).toBe(nextTo)
  })

  it("gives none for an enemy that isn't a target, an empty tile, or no menu", () => {
    expect(forecastAt(battle, { kind: 'acting', unit: 'a1' }, hero, new Set(['e1']), farAway.tile)).toBeNull()
    expect(forecastAt(battle, { kind: 'acting', unit: 'a1' }, hero, new Set(['e1']), { x: 4, y: 4 })).toBeNull()
    expect(forecastAt(battle, { kind: 'idle' }, hero, new Set(['e1']), nextTo.tile)).toBeNull()
  })
})

describe('aimingInfo', () => {
  it('is empty when no aimed spell is picked', () => {
    const aiming = aimingInfo(battle, { kind: 'acting', unit: 'a1' }, hero)
    expect(aiming.aiming).toBeNull()
    expect(aiming.aimable.size).toBe(0)
    expect(aiming.aimHits.size).toBe(0)
  })

  it('lights up tiles to aim at, and what the spell hits from the hovered one', () => {
    const caster = testUnit({ spells: ['fireball'], mp: 50, maxMp: 50 })
    const aimingBattle = testBattle([caster, nextTo])
    const notHovering = aimingInfo(aimingBattle, { kind: 'targeting', unit: 'a1', move: 'fireball' }, caster)
    expect(notHovering.aiming).toBe('fireball')
    expect(notHovering.aimable.size).toBeGreaterThan(0)
    expect(notHovering.aimHits.size).toBe(0)
    const hover = { x: 1, y: 0 }
    const hovering = aimingInfo(aimingBattle, { kind: 'targeting', unit: 'a1', move: 'fireball', hover }, caster)
    expect(hovering.aimHits.has('1,0')).toBe(true)
  })
})

describe('livingEnemy', () => {
  it('finds a standing enemy, but not a fallen one or an adventurer', () => {
    const fallen = testEnemy({ id: 'e3', hp: 0 })
    const withFallen = testBattle([hero, nextTo, fallen])
    expect(livingEnemy(withFallen, 'e1')).toBe(nextTo)
    expect(livingEnemy(withFallen, 'e3')).toBeUndefined()
    expect(livingEnemy(withFallen, 'a1')).toBeUndefined()
    expect(livingEnemy(withFallen, null)).toBeUndefined()
  })
})

describe('unitOnTile', () => {
  it('finds whoever stands there', () => {
    expect(unitOnTile(battle, nextTo.tile)).toBe(nextTo)
  })

  it('finds a fallen ally lying there when nobody stands on the tile', () => {
    const lying = testUnit({ id: 'a2', hp: 0, tile: { x: 3, y: 3 } })
    expect(unitOnTile(testBattle([hero, lying]), { x: 3, y: 3 })).toBe(lying)
  })

  it('prefers someone standing over an ally lying on the same tile', () => {
    const lying = testUnit({ id: 'a2', hp: 0, tile: nextTo.tile })
    expect(unitOnTile(testBattle([lying, nextTo]), nextTo.tile)).toBe(nextTo)
  })
})

describe('keysOf', () => {
  it('turns tiles into a set of keys', () => {
    expect(keysOf([{ x: 1, y: 2 }, { x: 3, y: 4 }])).toEqual(new Set(['1,2', '3,4']))
  })
})
