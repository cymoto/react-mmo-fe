import { describe, expect, it } from 'vitest'
import type { EnemyAbility } from '../abilities'
import { onHit } from '../onHit'
import { findUnit } from '../../battleState'
import { makeTestBattle } from '../../tests/testBattle'
import { makeTestUnit } from '../../tests/testUnit'

const hero = (id: string, x: number, y: number, more = {}) => makeTestUnit({ id, name: id, tile: { x, y }, hp: 20, maxHp: 20, ...more })
const foe = (id: string, x: number, y: number, ability: EnemyAbility, more = {}) =>
  makeTestUnit({ id, name: id, side: 'enemy', tile: { x, y }, hp: 10, maxHp: 20, ability, resistance: 10, ...more })

describe('abilities on a hit', () => {
  it('a boulder also hits the target’s side next to it, for half', () => {
    const troll = foe('t', 6, 2, { kind: 'splash', share: 0.5 })
    const battle = makeTestBattle([troll, hero('a1', 3, 2), hero('a2', 3, 3), hero('a3', 1, 1)])
    const after = onHit(battle, troll, findUnit(battle, 'a1')!, 6)
    expect(findUnit(after, 'a2')!.hp).toBe(17)
    expect(findUnit(after, 'a3')!.hp).toBe(20)
  })

  it('a siphon heals the attacker by half the damage, rounded up', () => {
    const necro = foe('n', 6, 2, { kind: 'siphon', share: 0.5 })
    const battle = makeTestBattle([necro, hero('a1', 3, 2)])
    expect(findUnit(onHit(battle, necro, findUnit(battle, 'a1')!, 5), 'n')!.hp).toBe(13)
  })

  it('a chill drains MP from the target, not below 0', () => {
    const wizard = foe('i', 6, 2, { kind: 'chill', mp: 2 })
    const battle = makeTestBattle([wizard, hero('a1', 3, 2, { mp: 3, maxMp: 6 })])
    const once = onHit(battle, wizard, findUnit(battle, 'a1')!, 4)
    expect(findUnit(once, 'a1')!.mp).toBe(1)
    expect(findUnit(onHit(once, wizard, findUnit(once, 'a1')!, 4), 'a1')!.mp).toBe(0)
  })

  it('a unit with no ability does nothing more on a hit', () => {
    const plain = makeTestUnit({ id: 'e1', side: 'enemy' })
    const battle = makeTestBattle([plain, hero('a1', 3, 2)])
    expect(onHit(battle, plain, findUnit(battle, 'a1')!, 4)).toBe(battle)
  })

  it('a boulder skips the target’s allies on a diagonal, and never hits the thrower’s own side', () => {
    const troll = foe('t', 2, 0, { kind: 'splash', share: 0.5 })
    const minion = foe('e2', 1, 1, { kind: 'regenerate', amount: 0 })
    const battle = makeTestBattle([troll, hero('a1', 1, 0), hero('diag', 0, 1), minion])
    expect(onHit(battle, troll, findUnit(battle, 'a1')!, 6)).toBe(battle)
  })

  it('a siphon at full HP and a chill on someone with no MP change nothing', () => {
    const necro = foe('n', 1, 0, { kind: 'siphon', share: 0.5 }, { hp: 20 })
    const wizard = foe('w', 1, 0, { kind: 'chill', mp: 3 })
    const full = makeTestBattle([necro, hero('a1', 0, 0)])
    expect(onHit(full, necro, findUnit(full, 'a1')!, 5)).toBe(full)
    const empty = makeTestBattle([wizard, hero('a1', 0, 0, { mp: 0 })])
    expect(onHit(empty, wizard, findUnit(empty, 'a1')!, 5)).toBe(empty)
  })
})
