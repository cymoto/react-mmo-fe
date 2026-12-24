import { describe, expect, it } from 'vitest'
import { POISON_HP_SHARE, POISON_TURNS } from '../../../config/combat'
import { ENEMIES, MINIONS_BY_TAG } from '../../../config/enemies'
import { SeededDice } from '../../../core/random'
import { onHit } from '../../abilities/abilities'
import { findUnit } from '../../battleState'
import { runEnemyPhase } from '../../turns/enemyPhase'
import { startPlayerTurn } from '../../turns/newTurn'
import { isPoisoned, poisonDamage, poisoned, poisonTick } from '../poison'
import { makeTestBattle } from '../../tests/testBattle'
import { makeTestUnit } from '../../tests/testUnit'

const mira = (more = {}) => makeTestUnit({ id: 'a1', name: 'Mira', tile: { x: 1, y: 1 }, hp: 20, maxHp: 20, ...more })
const spider = (more = {}) =>
  makeTestUnit({ id: 'e1', name: 'Giant spider', side: 'enemy', tile: { x: 2, y: 1 }, hp: 10, maxHp: 10, ability: { kind: 'poison' }, ...more })

describe('the poison numbers', () => {
  it('lasts 3 turns and takes 10% of the most HP', () => {
    expect(POISON_TURNS).toBe(3)
    expect(POISON_HP_SHARE).toBe(0.1)
  })
})

describe('isPoisoned', () => {
  it('is false with no poisonTurns (an older saved battle) or 0, true above 0', () => {
    expect(isPoisoned(mira())).toBe(false)
    expect(isPoisoned(mira({ poisonTurns: 0 }))).toBe(false)
    expect(isPoisoned(mira({ poisonTurns: 2 }))).toBe(true)
  })
})

describe('poisoned', () => {
  it('poisons the unit for 3 turns', () => {
    expect(poisoned(mira()).poisonTurns).toBe(POISON_TURNS)
  })

  it("doesn't stack: poisoning again only resets the turns to 3", () => {
    expect(poisoned(mira({ poisonTurns: 1 })).poisonTurns).toBe(POISON_TURNS)
    expect(poisoned(mira({ poisonTurns: 3 })).poisonTurns).toBe(POISON_TURNS)
  })
})

describe('poisonDamage', () => {
  it('is 10% of the most HP, rounded, and at least 1', () => {
    expect(poisonDamage(mira({ maxHp: 20 }))).toBe(2)
    expect(poisonDamage(mira({ maxHp: 25 }))).toBe(3)
    expect(poisonDamage(mira({ maxHp: 24 }))).toBe(2)
    expect(poisonDamage(mira({ maxHp: 4 }))).toBe(1)
  })
})

describe('poisonTick', () => {
  it("hurts each poisoned unit of that side, one turn closer to wearing off, and logs it", () => {
    const battle = makeTestBattle([mira({ poisonTurns: 3 }), spider()])
    const after = poisonTick(battle, 'party')
    expect(findUnit(after, 'a1')).toMatchObject({ hp: 18, poisonTurns: 2 })
    expect(after.log).toEqual(['Mira takes 2 poison damage.'])
  })

  it('leaves the other side and unpoisoned units alone', () => {
    const battle = makeTestBattle([mira(), spider({ poisonTurns: 2 })])
    expect(poisonTick(battle, 'party')).toBe(battle)
  })

  it('says when the poison wears off', () => {
    const after = poisonTick(makeTestBattle([mira({ poisonTurns: 1 }), spider()]), 'party')
    expect(findUnit(after, 'a1')!.poisonTurns).toBe(0)
    expect(after.log).toEqual(['Mira takes 2 poison damage.', 'The poison wears off Mira.'])
  })

  it('can make a unit fall, and the battle is lost when nobody is left', () => {
    const after = poisonTick(makeTestBattle([mira({ hp: 1, poisonTurns: 2 }), spider()]), 'party')
    expect(findUnit(after, 'a1')!.hp).toBe(0)
    expect(after.log).toContain('Mira falls.')
    expect(after.result).toBe('lost')
  })

  it('3 turns of poison take 3 bites of HP in all', () => {
    let battle = poisonTick(makeTestBattle([mira({ poisonTurns: POISON_TURNS }), spider()]), 'party')
    battle = poisonTick(poisonTick(poisonTick(battle, 'party'), 'party'), 'party')
    expect(findUnit(battle, 'a1')).toMatchObject({ hp: 14, poisonTurns: 0 })
  })
})

describe("the giant spider's bite", () => {
  it('poisons the target when it lands', () => {
    const battle = makeTestBattle([spider(), mira()])
    const after = onHit(battle, spider(), findUnit(battle, 'a1')!, 3)
    expect(findUnit(after, 'a1')!.poisonTurns).toBe(POISON_TURNS)
    expect(after.log).toEqual(['Mira is poisoned!'])
  })

  it('only resets the turns on someone already poisoned', () => {
    const battle = makeTestBattle([spider(), mira({ poisonTurns: 1 })])
    const after = onHit(battle, spider(), findUnit(battle, 'a1')!, 3)
    expect(findUnit(after, 'a1')!.poisonTurns).toBe(POISON_TURNS)
  })

  it("doesn't poison when a Barrier took the whole bite, or the target fell", () => {
    const battle = makeTestBattle([spider(), mira()])
    expect(onHit(battle, spider(), findUnit(battle, 'a1')!, 0)).toBe(battle)
    const fallen = makeTestBattle([spider(), mira({ hp: 0 })])
    expect(onHit(fallen, spider(), findUnit(fallen, 'a1')!, 3)).toBe(fallen)
  })

  it('poisons a hero it bites on the enemy turn', () => {
    // A slow, sure biter right next to Mira, so it hits (Mira has no agility to dodge).
    const battle = makeTestBattle([spider({ agility: 5 }), mira()])
    const after = runEnemyPhase(battle, new SeededDice(1))
    expect(findUnit(after, 'a1')!.poisonTurns).toBe(POISON_TURNS)
  })
})

describe('when poison hurts', () => {
  it("a poisoned hero is hurt at the start of your turn, after the 'Turn N.' line", () => {
    const after = startPlayerTurn(makeTestBattle([mira({ poisonTurns: 3 }), spider({ tile: { x: 6, y: 5 } })], { turn: 2 }))
    expect(findUnit(after, 'a1')).toMatchObject({ hp: 18, poisonTurns: 2 })
    expect(after.log).toEqual(['Turn 3.', 'Mira takes 2 poison damage.'])
  })

  it('a poisoned enemy is hurt at the start of the enemy turn', () => {
    const battle = makeTestBattle([mira({ tile: { x: 0, y: 0 } }), makeTestUnit({ id: 'e2', name: 'Skeleton', side: 'enemy', tile: { x: 7, y: 5 }, hp: 10, maxHp: 10, poisonTurns: 2 })])
    const after = runEnemyPhase(battle, new SeededDice(1))
    expect(findUnit(after, 'e2')).toMatchObject({ hp: 9, poisonTurns: 1 })
    expect(after.log).toContain('Skeleton takes 1 poison damage.')
  })
})

describe('the giant spider', () => {
  it('is an enemy kind with the poison ability', () => {
    expect(ENEMIES.giant_spider).toMatchObject({ name: 'Giant spider', ability: { kind: 'poison' } })
  })

  it("fights beside Mother Ossuary's fast hunters (the graves tag)", () => {
    expect(MINIONS_BY_TAG.graves).toContain('giant_spider')
  })
})

describe('poison edge cases', () => {
  it('never takes more HP than the unit has left, and the log says what it really took', () => {
    const after = poisonTick(makeTestBattle([mira({ hp: 1, poisonTurns: 2 }), mira({ id: 'a2', name: 'Bram', tile: { x: 0, y: 5 } }), spider()]), 'party')
    expect(findUnit(after, 'a1')!.hp).toBe(0)
    expect(after.log[0]).toBe('Mira takes 1 poison damage.')
  })

  it('a unit that falls to poison gets no "wears off" line, even on its last poisoned turn', () => {
    const after = poisonTick(makeTestBattle([mira({ hp: 1, poisonTurns: 1 }), mira({ id: 'a2', name: 'Bram', tile: { x: 0, y: 5 } }), spider()]), 'party')
    expect(after.log).toEqual(['Mira takes 1 poison damage.', 'Mira falls.'])
  })

  it('hurts every poisoned unit on the side, each by its own share', () => {
    const bram = mira({ id: 'a2', name: 'Bram', tile: { x: 0, y: 5 }, hp: 40, maxHp: 40, poisonTurns: 1 })
    const after = poisonTick(makeTestBattle([mira({ poisonTurns: 2 }), bram, spider()]), 'party')
    expect(findUnit(after, 'a1')!.hp).toBe(18)
    expect(findUnit(after, 'a2')!.hp).toBe(36)
  })

  it('does nothing once the battle is already over', () => {
    const battle = makeTestBattle([mira({ poisonTurns: 2 }), spider()], { result: 'won' })
    expect(poisonTick(battle, 'party')).toBe(battle)
  })

  it('leaves a fallen unit that was still marked poisoned alone', () => {
    const battle = makeTestBattle([mira({ hp: 0, poisonTurns: 2 }), mira({ id: 'a2', name: 'Bram', tile: { x: 0, y: 5 } }), spider()])
    expect(poisonTick(battle, 'party')).toBe(battle)
  })

  it("doesn't poison a cart or a door", () => {
    const cart = makeTestUnit({ id: 'cart', name: 'Cart', structure: 'cart', tile: { x: 1, y: 1 } })
    const battle = makeTestBattle([spider(), cart, mira({ tile: { x: 0, y: 5 } })])
    expect(onHit(battle, spider(), cart, 3)).toBe(battle)
  })

  it('a poisoned enemy that falls to poison as its turn starts does not act', () => {
    // The spider stands right next to Mira, but the poison takes its last HP first.
    const battle = makeTestBattle([spider({ hp: 1, poisonTurns: 2, agility: 5 }), mira(), makeTestUnit({ id: 'e2', side: 'enemy', name: 'Skeleton', tile: { x: 7, y: 5 }, moveRange: 0 })])
    const after = runEnemyPhase(battle, new SeededDice(1))
    expect(findUnit(after, 'e1')!.hp).toBe(0)
    expect(findUnit(after, 'a1')!.poisonTurns ?? 0).toBe(0)
  })
})
