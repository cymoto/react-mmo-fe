import { describe, expect, it } from 'vitest'
import { aimingInfo } from '../aimingInfo'
import { testBattle, testEnemy, testUnit } from '../../tests/fixtures'

const hero = testUnit({ tile: { x: 0, y: 0 } })
const nextTo = testEnemy({ tile: { x: 1, y: 0 } })
const battle = testBattle([hero, nextTo])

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
