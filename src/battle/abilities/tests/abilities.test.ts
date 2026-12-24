import { describe, expect, it } from 'vitest'
import { SeededDice } from '../../../core/random'
import { blast, drainLife, regenerate, withFallen, type EnemyAbility } from '../abilities'
import { findUnit } from '../../battleState'
import { runEnemyPhase } from '../../turns/enemyPhase'
import { makeTestBattle } from '../../tests/testBattle'
import { makeTestUnit } from '../../tests/testUnit'

const hero = (id: string, x: number, y: number, more = {}) => makeTestUnit({ id, name: id, tile: { x, y }, hp: 20, maxHp: 20, ...more })
const foe = (id: string, x: number, y: number, ability: EnemyAbility, more = {}) =>
  makeTestUnit({ id, name: id, side: 'enemy', tile: { x, y }, hp: 10, maxHp: 20, ability, resistance: 10, ...more })

describe('life drain (the wraith)', () => {
  const wraith = foe('w', 4, 2, { kind: 'lifeDrain', range: 3, amount: 2 })

  it('takes HP from every hero within 3 steps and heals itself by the total', () => {
    const battle = makeTestBattle([wraith, hero('a1', 2, 2), hero('a2', 4, 5), hero('a3', 0, 0)])
    const after = drainLife(battle, 'w')
    expect(findUnit(after, 'a1')!.hp).toBe(18)
    expect(findUnit(after, 'a2')!.hp).toBe(18)
    expect(findUnit(after, 'a3')!.hp).toBe(20)
    expect(findUnit(after, 'w')!.hp).toBe(14)
  })

  it('never heals past its most HP, and a hero can fall to it', () => {
    const battle = makeTestBattle([{ ...wraith, hp: 19 }, hero('a1', 3, 2, { hp: 1 })])
    const after = drainLife(battle, 'w')
    expect(findUnit(after, 'w')!.hp).toBe(20)
    expect(findUnit(after, 'a1')!.hp).toBe(0)
  })

  it('is what the wraith does on the enemy turn when heroes are close', () => {
    const battle = makeTestBattle([wraith, hero('a1', 3, 2)])
    const after = runEnemyPhase(battle, new SeededDice(1))
    expect(after.log.some((line) => line.includes('drains'))).toBe(true)
  })
})

describe('blast (the powder keg)', () => {
  it('hits every unit next to it, on both sides, and the keg falls', () => {
    const keg = foe('k', 3, 3, { kind: 'blast', radius: 1 }, { attack: 7 })
    const ally = foe('e2', 3, 2, { kind: 'regenerate', amount: 0 }, { hp: 20, defense: 0 })
    const battle = makeTestBattle([keg, hero('a1', 4, 3, { defense: 0 }), ally, hero('a2', 6, 3)])
    const after = blast(battle, 'k', new SeededDice(1), false)
    expect(findUnit(after, 'k')!.hp).toBe(0)
    expect(findUnit(after, 'a1')!.hp).toBe(20 - 10)
    expect(findUnit(after, 'e2')!.hp).toBe(20 - 10)
    expect(findUnit(after, 'a2')!.hp).toBe(20)
  })
})

describe('regenerate (the bog slime)', () => {
  it('heals at the start of its turn, up to its most HP', () => {
    const slime = foe('s', 5, 5, { kind: 'regenerate', amount: 2 })
    expect(findUnit(regenerate(makeTestBattle([slime]), 's'), 's')!.hp).toBe(12)
    expect(findUnit(regenerate(makeTestBattle([{ ...slime, hp: 19 }]), 's'), 's')!.hp).toBe(20)
  })
})

describe('ability edge cases', () => {
  it('a blast skips units already fallen, and the shield halves it only for the party', () => {
    const keg = foe('k', 3, 3, { kind: 'blast', radius: 1 }, { attack: 7 })
    const ally = foe('e2', 3, 2, { kind: 'regenerate', amount: 0 }, { hp: 20, defense: 0 })
    const fallen = hero('dead', 2, 3, { hp: 0 })
    const battle = makeTestBattle([keg, hero('a1', 4, 3, { defense: 0 }), ally, fallen, hero('a2', 6, 3)])
    const after = blast(battle, 'k', new SeededDice(1), true)
    expect(findUnit(after, 'a1')!.hp).toBe(20 - 5)
    expect(findUnit(after, 'e2')!.hp).toBe(20 - 10)
    expect(after.log.some((line) => line.includes('hits dead'))).toBe(false)
  })

  it('life drain reaching nobody heals nothing', () => {
    const wraith = foe('w', 7, 5, { kind: 'lifeDrain', range: 2, amount: 2 })
    const after = drainLife(makeTestBattle([wraith, hero('a1', 0, 0)]), 'w')
    expect(findUnit(after, 'w')!.hp).toBe(10)
    expect(findUnit(after, 'a1')!.hp).toBe(20)
  })

  it('life drain never takes more than a hero has left', () => {
    const wraith = foe('w', 2, 0, { kind: 'lifeDrain', range: 3, amount: 5 })
    const after = drainLife(makeTestBattle([wraith, hero('a1', 0, 0, { hp: 2 }), hero('a2', 1, 0)]), 'w')
    expect(findUnit(after, 'w')!.hp).toBe(10 + 2 + 5)
    expect(after.log).toContain('w drains 7 HP from the heroes around it.')
  })

  it('regenerate does nothing at full HP, once fallen, or for a unit without it', () => {
    const slime = foe('s', 5, 5, { kind: 'regenerate', amount: 2 })
    const full = makeTestBattle([{ ...slime, hp: 20 }])
    expect(regenerate(full, 's')).toBe(full)
    const fallen = makeTestBattle([{ ...slime, hp: 0 }])
    expect(regenerate(fallen, 's')).toBe(fallen)
    const plain = makeTestBattle([{ ...slime, ability: null }])
    expect(regenerate(plain, 's')).toBe(plain)
  })

  it('withFallen names only the units that fell this time', () => {
    const before = makeTestBattle([hero('a1', 0, 0), hero('a2', 1, 0, { hp: 0 }), foe('e1', 5, 5, { kind: 'poison' })])
    const after = { ...before, units: before.units.map((unit) => (unit.id === 'a1' ? { ...unit, hp: 0 } : unit)) }
    const result = withFallen(before, after)
    expect(result.log).toEqual(['a1 falls.'])
    expect(result.result).toBe('lost')
  })
})
