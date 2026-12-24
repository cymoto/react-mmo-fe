import { describe, expect, it } from 'vitest'
import { ENEMIES } from '../../../config/enemies'
import { WEAPONS } from '../../../config/weapons'
import { SeededDice } from '../../../core/random'
import { findUnit } from '../../battleState'
import { canCounter, counterAttack } from '../counterAttack'
import { runEnemyPhase } from '../../turns/enemyPhase'
import { answerParry, attackUnit } from '../../turns/playerTurn'
import { bossUnit, enemyUnit } from '../../enemies/enemyUnits'
import { makeTestBattle } from '../../tests/testBattle'
import { makeTestUnit } from '../../tests/testUnit'

// 10 Wisdom (resistance) on everyone: hits aren't rolled up or down. 0 Agility: nobody dodges.
const hero = makeTestUnit({ id: 'a1', name: 'Mira', tile: { x: 0, y: 0 }, hp: 20, attack: 4, defense: 1, resistance: 10 })
const spare = makeTestUnit({ id: 'a2', name: 'Bram', tile: { x: 0, y: 5 }, hp: 20, resistance: 10 })
const brute = makeTestUnit({ id: 'e1', side: 'enemy', name: 'Brute', tile: { x: 1, y: 0 }, hp: 20, attack: 3, resistance: 10, counterAttack: true })
const dice = () => new SeededDice(9)

describe('counter attacks on your attacks', () => {
  it('an enemy with a counter attack hits back after your melee hit', () => {
    const after = attackUnit(makeTestBattle([hero, spare, brute]), 'a1', 'e1', dice())
    expect(findUnit(after, 'e1')!.hp).toBeLessThan(20)
    expect(findUnit(after, 'a1')!.hp).toBeLessThan(20)
    expect(after.log.some((line) => line.includes('Brute counters Mira'))).toBe(true)
  })

  it('an enemy without one does not', () => {
    const plain = { ...brute, counterAttack: false }
    const after = attackUnit(makeTestBattle([hero, spare, plain]), 'a1', 'e1', dice())
    expect(findUnit(after, 'a1')!.hp).toBe(20)
  })

  it('only melee: a shot from further away gets no counter', () => {
    const archer = { ...hero, attackRange: 3 }
    const far = { ...brute, tile: { x: 2, y: 0 } }
    const after = attackUnit(makeTestBattle([archer, spare, far]), 'a1', 'e1', dice())
    expect(findUnit(after, 'e1')!.hp).toBeLessThan(20)
    expect(findUnit(after, 'a1')!.hp).toBe(20)
  })

  it('an enemy that falls to the hit cannot counter', () => {
    const weak = { ...brute, hp: 1, maxHp: 1 }
    const after = attackUnit(makeTestBattle([hero, spare, weak]), 'a1', 'e1', dice())
    expect(findUnit(after, 'a1')!.hp).toBe(20)
  })
})

describe('a hero’s counter attack, after parrying every arrow', () => {
  const guard = { ...hero, canParry: true, counterAttack: true }
  const skeleton = { ...brute, counterAttack: false }
  const paused = () => runEnemyPhase(makeTestBattle([guard, spare, skeleton]), dice())

  it('a full parry blocks the hit and the hero hits back', () => {
    const start = paused()
    const after = answerParry(start, start.parry!.arrows, dice())
    expect(findUnit(after, 'a1')!.hp).toBe(20)
    expect(findUnit(after, 'e1')!.hp).toBeLessThan(20)
    expect(after.log.some((line) => line.includes('Mira counters Brute'))).toBe(true)
  })

  it('a missed parry lets the hit land and there is no counter', () => {
    const start = paused()
    const after = answerParry(start, [], dice())
    expect(findUnit(after, 'a1')!.hp).toBeLessThan(20)
    expect(findUnit(after, 'e1')!.hp).toBe(20)
  })

  it('a hero who can parry but has no counter weapon only blocks', () => {
    const start = runEnemyPhase(makeTestBattle([{ ...guard, counterAttack: false }, spare, skeleton]), dice())
    const after = answerParry(start, start.parry!.arrows, dice())
    expect(findUnit(after, 'e1')!.hp).toBe(20)
  })
})

describe('who has a counter attack', () => {
  it('every boss', () => {
    expect(bossUnit('Gorlag', 3, 0, { x: 5, y: 2 }).counterAttack).toBe(true)
  })

  it('light weapons and the lance and shield, not the rest', () => {
    expect(WEAPONS.dagger.counters).toBe(true)
    expect(WEAPONS['wooden-club'].counters).toBe(true)
    expect(WEAPONS['short-sword'].counters).toBe(true)
    expect(WEAPONS['lance-and-shield'].counters).toBe(true)
    expect(WEAPONS['parrying-knife'].counters).toBe(true)
    expect('counters' in WEAPONS.musket).toBe(false)
    expect('counters' in WEAPONS['great-axe']).toBe(false)
  })

  it('enemies with light weapons, not archers or monsters', () => {
    expect(enemyUnit('bandit', 'e1', { x: 0, y: 0 }).counterAttack).toBe(true)
    expect(enemyUnit('club_troll', 'e1', { x: 0, y: 0 }).counterAttack).toBe(true)
    expect(enemyUnit('skeleton', 'e1', { x: 0, y: 0 }).counterAttack).toBe(true)
    expect(enemyUnit('bandit_archer', 'e1', { x: 0, y: 0 }).counterAttack).toBe(false)
    expect(enemyUnit('bog_slime', 'e1', { x: 0, y: 0 }).counterAttack).toBe(false)
    expect(Object.values(ENEMIES).filter((stats) => stats.counterAttack).length).toBeGreaterThan(0)
  })
})

describe('canCounter edge cases', () => {
  const fighting = makeTestBattle([hero, spare, brute])

  it('is true for a standing melee unit with a counter attack, side by side with its attacker', () => {
    expect(canCounter(fighting, brute, hero)).toBe(true)
  })

  it('is false for a ranged-only unit (it cannot hit the next tile), even right beside the attacker', () => {
    expect(canCounter(fighting, { ...brute, attackRange: 3, minAttackRange: 2 }, hero)).toBe(false)
  })

  it('is false for a unit whose attack is magic', () => {
    expect(canCounter(fighting, { ...brute, attackKind: 'magic' }, hero)).toBe(false)
  })

  it('is false when either one has fallen', () => {
    expect(canCounter(fighting, { ...brute, hp: 0 }, hero)).toBe(false)
    expect(canCounter(fighting, brute, { ...hero, hp: 0 })).toBe(false)
  })

  it('is false once the battle is over', () => {
    expect(canCounter({ ...fighting, result: 'won' }, brute, hero)).toBe(false)
  })

  it('is false two tiles apart, or diagonally', () => {
    expect(canCounter(fighting, { ...brute, tile: { x: 2, y: 0 } }, hero)).toBe(false)
    expect(canCounter(fighting, { ...brute, tile: { x: 1, y: 1 } }, hero)).toBe(false)
  })
})

describe('counterAttack edge cases', () => {
  it('a counter attack never brings another counter, even when both sides have one', () => {
    const fencer = { ...hero, counterAttack: true }
    const after = attackUnit(makeTestBattle([fencer, spare, brute]), 'a1', 'e1', dice())
    expect(after.log.filter((line) => line.includes('counters')).length).toBe(1)
  })

  it('hands back the same battle for a unit that is not there', () => {
    const battle = makeTestBattle([hero, spare, brute])
    expect(counterAttack(battle, 'a1', 'nobody', dice())).toBe(battle)
    expect(counterAttack(battle, 'nobody', 'e1', dice())).toBe(battle)
  })
})
