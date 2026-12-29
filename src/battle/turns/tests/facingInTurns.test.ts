/**
 * Facing during a battle's turns (see board/facing.ts): walking turns a unit the way it
 * went across the board, taking a walk back turns it back, and attacking or casting turns
 * it toward whoever (or wherever) it aims at. Enemies do the same on their turn.
 */
import { describe, expect, it } from 'vitest'
import { SeededDice } from '../../../core/random'
import { findUnit, type Battle } from '../../battleState'
import { facingOf } from '../../board/facing'
import { attackUnit, cancelMove, castSpell, castSpellAt, moveUnit } from '../playerTurn'
import { runEnemyPhase } from '../enemyPhase'
import { makeTestBattle } from '../../tests/testBattle'
import { makeTestUnit } from '../../tests/testUnit'

const mira = makeTestUnit({ id: 'a1', name: 'Mira', tile: { x: 3, y: 2 }, attack: 4, resistance: 10 })
const bram = makeTestUnit({ id: 'a2', name: 'Bram', tile: { x: 0, y: 5 } })
const skeleton = makeTestUnit({ id: 'e1', side: 'enemy', name: 'Skeleton', tile: { x: 7, y: 5 }, hp: 12, maxHp: 12 })
const dice = () => new SeededDice(5)

/** Which way a unit faces in a battle. */
const facingIn = (battle: Battle, id: string) => {
  return facingOf(findUnit(battle, id)!)
}

describe('walking on your turn', () => {
  const battle = makeTestBattle([mira, bram, skeleton])

  it('a hero who walks left turns left, and one who walks right faces right', () => {
    expect(facingIn(moveUnit(battle, 'a1', { x: 1, y: 2 }), 'a1')).toBe('left')
    expect(facingIn(moveUnit(battle, 'a1', { x: 5, y: 1 }), 'a1')).toBe('right')
  })

  it('a hero who walks straight up keeps the facing they had', () => {
    const lookingLeft = makeTestBattle([{ ...mira, facing: 'left' }, bram, skeleton])
    expect(facingIn(moveUnit(lookingLeft, 'a1', { x: 3, y: 0 }), 'a1')).toBe('left')
  })

  it('taking the walk back turns them back the way they faced before it', () => {
    const back = cancelMove(moveUnit(battle, 'a1', { x: 1, y: 2 }), 'a1')
    expect(facingIn(back, 'a1')).toBe('right')
  })
})

describe('attacking and casting on your turn', () => {
  it('a hero turns toward the enemy they attack', () => {
    const toTheLeft = makeTestBattle([mira, bram, { ...skeleton, tile: { x: 2, y: 2 } }])
    expect(facingIn(attackUnit(toTheLeft, 'a1', 'e1', dice()), 'a1')).toBe('left')
  })

  it('a hero turns toward the enemy even when the shot misses', () => {
    const archer = { ...mira, attackRange: 3, ammo: { kind: 'arrows' as const, perAttack: 1 } }
    const battle = makeTestBattle([archer, bram, { ...skeleton, tile: { x: 1, y: 2 } }])
    expect(facingIn(attackUnit(battle, 'a1', 'e1', dice(), { offCentre: 1 }), 'a1')).toBe('left')
  })

  it('a caster turns toward the unit they cast on', () => {
    const mage = { ...mira, spells: ['firebolt' as const], mp: 6, maxMp: 6, spellPower: 3 }
    const battle = makeTestBattle([mage, bram, { ...skeleton, tile: { x: 1, y: 2 } }])
    expect(facingIn(castSpell(battle, 'a1', 'firebolt', 'e1', dice()), 'a1')).toBe('left')
  })

  it('a caster turns toward the tile they aim a spell at', () => {
    const mage = { ...mira, mp: 20, maxMp: 20, spellPower: 4, spells: ['fireball' as const] }
    const battle = makeTestBattle([mage, bram, { ...skeleton, tile: { x: 1, y: 2 }, hp: 30, maxHp: 30 }])
    expect(facingIn(castSpellAt(battle, 'a1', 'fireball', { x: 1, y: 2 }, dice()), 'a1')).toBe('left')
  })

  it('an enemy that counters turns toward the hero who hit it', () => {
    // The brute faces left, with the hero on its right: its counter turns it round.
    const brute = { ...skeleton, tile: { x: 2, y: 2 }, hp: 20, maxHp: 20, counterAttack: true, facing: 'left' as const }
    const after = attackUnit(makeTestBattle([mira, bram, brute]), 'a1', 'e1', dice())
    expect(after.log.some((line) => line.includes('Skeleton counters Mira'))).toBe(true)
    expect(facingIn(after, 'e1')).toBe('right')
  })
})

describe('the enemy turn', () => {
  it('an enemy that walks right toward the party turns right', () => {
    const behind = { ...skeleton, tile: { x: 0, y: 0 } }
    const farHero = { ...mira, tile: { x: 7, y: 0 } }
    const after = runEnemyPhase(makeTestBattle([farHero, { ...bram, tile: { x: 7, y: 5 } }, behind]), dice())
    expect(findUnit(after, 'e1')!.tile.x).toBeGreaterThan(0)
    expect(facingIn(after, 'e1')).toBe('right')
  })

  it('an enemy turns toward the hero it attacks', () => {
    const nextTo = { ...skeleton, tile: { x: 2, y: 2 } }
    const after = runEnemyPhase(makeTestBattle([{ ...mira, tile: { x: 3, y: 2 } }, bram, nextTo]), dice())
    expect(after.log.some((line) => line.includes('Skeleton'))).toBe(true)
    expect(facingIn(after, 'e1')).toBe('right')
  })
})
