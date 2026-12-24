import { describe, expect, it } from 'vitest'
import { describeBonus, GEAR } from '../../gear/gear'
import { makeTestAdventurer } from '../../heroes/tests/testAdventurer'
import { dodgeChance } from '../combat'
import { canAttack } from '../playerTurn'
import { makeTestBattle } from './testBattle'
import { makeTestUnit } from './testUnit'
import { unitFromAdventurer } from '../units'

const stats = { ...makeTestAdventurer().stats, wisdom: 6, agility: 5, strength: 1 }
const gunner = makeTestAdventurer({ stats, gear: { weapon: 'mortar', armor: null } })
const mortarUnit = (tile = { x: 0, y: 0 }) => unitFromAdventurer(gunner, 20, {}, tile)
const enemyAt = (x: number, y: number) => makeTestUnit({ id: 'e1', side: 'enemy', tile: { x, y }, hp: 30, maxHp: 30 })
const open = makeTestBattle([]).map

describe('the mortar', () => {
  it('needs Wisdom, hits with Wisdom, and can’t move and shoot', () => {
    expect(GEAR.mortar.needs.wisdom!).toBeGreaterThan(0)
    const unit = mortarUnit()
    expect(unit.attack).toBe(6 + GEAR.mortar.bonus.attack!)
    expect(unit.cantMoveAndShoot).toBe(true)
  })

  it('can’t hit anything within 2 squares, but reaches up to 10', () => {
    const unit = mortarUnit()
    expect(canAttack(unit, enemyAt(2, 0), open)).toBe(false)
    expect(canAttack(unit, enemyAt(1, 0), open)).toBe(false)
    expect(canAttack(unit, enemyAt(3, 0), open)).toBe(true)
    expect(canAttack(unit, enemyAt(7, 3), open)).toBe(true)
    expect(canAttack(unit, enemyAt(7, 4), open)).toBe(false)
  })

  it('fires over mountains (it arcs), unlike a musket', () => {
    const walled = { ...open, walls: [{ x: 3, y: 0 }] }
    expect(canAttack(mortarUnit(), enemyAt(6, 0), walled)).toBe(true)
  })

  it('leaves its holder no chance to dodge', () => {
    const slowEnemy = makeTestUnit({ side: 'enemy', agility: 0 })
    expect(dodgeChance(slowEnemy, mortarUnit())).toBe(0)
    const archer = unitFromAdventurer(makeTestAdventurer({ stats, gear: { weapon: 'hunting-bow', armor: null } }), 20, {}, { x: 0, y: 0 })
    expect(dodgeChance(slowEnemy, archer)).toBeGreaterThan(0)
  })

  it('says all that in the armory', () => {
    const text = describeBonus('mortar')
    expect(text).toContain('range 3 to 10')
    expect(text).toContain('fires over mountains')
    expect(text).toContain('no dodging')
  })
})
