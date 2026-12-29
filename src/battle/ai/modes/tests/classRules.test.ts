import { describe, expect, it } from 'vitest'
import { makeTestBattle } from '../../../tests/testBattle'
import { decideTurn } from '../../decideTurn'
import { makeEnemy, makePlayer } from '../../tests/testAi'

describe('decideTurn for a rifleman (can’t move and shoot)', () => {
  it('stays put and shoots when an adventurer is already in range', () => {
    const hero = makePlayer('a1', 1, 0)
    const rifleman = makeEnemy('e1', 5, 0, ['skirmisher'], { attackRange: 5, cantMoveAndShoot: true })
    const plan = decideTurn(makeTestBattle([hero, rifleman]), 'e1')
    expect(plan.moveTo).toEqual({ x: 5, y: 0 })
    expect(plan.targetId).toBe('a1')
  })

  it('walks closer without shooting when nobody is in range', () => {
    const hero = makePlayer('a1', 0, 0)
    const rifleman = makeEnemy('e1', 7, 5, ['brute'], { attackRange: 3, cantMoveAndShoot: true })
    const plan = decideTurn(makeTestBattle([hero, rifleman]), 'e1')
    expect(plan.moveTo).not.toEqual({ x: 7, y: 5 })
    expect(plan.targetId).toBeNull()
  })
})

describe('decideTurn for an enemy priest', () => {
  const priestStats = { spells: ['heal' as const], divinity: 9, maxDivinity: 9, miraclePower: 2 }

  it('heals a badly hurt ally it can reach instead of attacking', () => {
    const hero = makePlayer('a1', 0, 0)
    const hurt = makeEnemy('e1', 4, 2, ['brute'], { hp: 4, maxHp: 20 })
    const priest = makeEnemy('e2', 7, 2, ['vulnerable'], priestStats)
    const plan = decideTurn(makeTestBattle([hero, hurt, priest]), 'e2')
    expect(plan.spell).toBe('heal')
    expect(plan.targetId).toBe('e1')
  })

  it('heals the most hurt ally first', () => {
    const hero = makePlayer('a1', 0, 0)
    const scratched = makeEnemy('e1', 6, 1, ['brute'], { hp: 12, maxHp: 20 })
    const dying = makeEnemy('e3', 6, 3, ['brute'], { hp: 2, maxHp: 20 })
    const priest = makeEnemy('e2', 7, 2, ['vulnerable'], priestStats)
    expect(decideTurn(makeTestBattle([hero, scratched, dying, priest]), 'e2').targetId).toBe('e3')
  })

  it('fights as usual when nobody needs healing or it can’t pay', () => {
    const hero = makePlayer('a1', 0, 0)
    const hurt = makeEnemy('e1', 4, 2, ['brute'], { hp: 4, maxHp: 20 })
    const fine = makeEnemy('e1', 4, 2, ['brute'])
    const priest = makeEnemy('e2', 7, 2, ['vulnerable'], priestStats)
    expect(decideTurn(makeTestBattle([hero, fine, priest]), 'e2').spell).toBeUndefined()
    const broke = { ...priest, divinity: 0 }
    expect(decideTurn(makeTestBattle([hero, hurt, broke]), 'e2').spell).toBeUndefined()
  })
})
