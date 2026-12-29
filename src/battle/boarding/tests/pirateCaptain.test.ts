/**
 * The Pirate Captain (see pirateCaptain.ts): each turn it fires its pistol and strikes
 * with its sword, both in the same turn.
 */
import { describe, expect, it } from 'vitest'
import { PISTOL_ATTACK, PISTOL_RANGE } from '../../../config/boarding'
import { ENEMIES } from '../../../config/enemies'
import { SeededDice } from '../../../core/random'
import { findUnit } from '../../battleState'
import { makeTestBattle } from '../../tests/testBattle'
import { makeTestUnit } from '../../tests/testUnit'
import { isPistolAndSword, pistolAndSwordTurn } from '../pirateCaptain'

/** Dice that never dodge (every roll is high enough to hit, see combat.ts) but always roll the same. */
const dice = () => new SeededDice(7)

const captainAt = (x: number, y: number) =>
  makeTestUnit({
    id: 'pirate-captain',
    name: 'Pirate Captain',
    side: 'enemy',
    kind: 'pirate_captain',
    tile: { x, y },
    attack: 5,
    agility: 0,
    ability: { kind: 'pistolAndSword', pistolRange: PISTOL_RANGE, pistolAttack: PISTOL_ATTACK },
  })
const hero = (id: string, x: number, y: number) => makeTestUnit({ id, name: id, tile: { x, y }, hp: 40, maxHp: 40, agility: 0, noDodge: true })

describe('the Pirate Captain', () => {
  it('has the pistol-and-sword ability, its pistol reaching half a musket’s range', () => {
    expect(isPistolAndSword(captainAt(0, 0))).toBe(true)
    expect(ENEMIES.pirate_captain.ability).toEqual({ kind: 'pistolAndSword', pistolRange: PISTOL_RANGE, pistolAttack: PISTOL_ATTACK })
    expect(PISTOL_RANGE).toBe(2)
  })

  it('shoots and then strikes the hero next to it when nobody else is in reach: two hits, each its own fight scene', () => {
    const battle = makeTestBattle([captainAt(3, 3), hero('a1', 4, 3)])
    const after = pistolAndSwordTurn(battle, 'pirate-captain', 'a1', dice(), false)
    expect(after.scenes).toHaveLength(2)
    expect(after.scenes.every((scene) => scene.actorId === 'pirate-captain' && scene.results[0].unitId === 'a1')).toBe(true)
    expect(findUnit(after, 'a1')!.hp).toBeLessThan(40)
    // The captain keeps its own sword numbers afterwards.
    expect(findUnit(after, 'pirate-captain')).toMatchObject({ attack: 5, attackRange: 1 })
  })

  it('shoots a hero 2 tiles away with the pistol, and strikes another one next to it with the sword', () => {
    const battle = makeTestBattle([captainAt(3, 3), hero('far', 5, 3), hero('near', 3, 4)])
    const after = pistolAndSwordTurn(battle, 'pirate-captain', 'far', dice(), false)
    expect(findUnit(after, 'far')!.hp).toBeLessThan(40)
    expect(findUnit(after, 'near')!.hp).toBeLessThan(40)
  })

  it('shoots the weakest hero in the pistol’s reach and slashes another: the one it picked, next to it', () => {
    const battle = makeTestBattle([captainAt(3, 3), hero('picked', 4, 3), { ...hero('weak', 3, 5), hp: 20 }, hero('strong', 5, 3)])
    const after = pistolAndSwordTurn(battle, 'pirate-captain', 'picked', dice(), false)
    expect(after.scenes.map((scene) => scene.results[0].unitId)).toEqual(['weak', 'picked'])
    expect(findUnit(after, 'strong')!.hp).toBe(40)
  })

  it('only shoots when nobody is next to it, and does nothing with nobody in reach', () => {
    const shot = pistolAndSwordTurn(makeTestBattle([captainAt(3, 3), hero('far', 5, 3)]), 'pirate-captain', null, dice(), false)
    expect(shot.scenes).toHaveLength(1)
    const nobody = makeTestBattle([captainAt(0, 0), hero('far', 7, 5)])
    expect(pistolAndSwordTurn(nobody, 'pirate-captain', null, dice(), false)).toBe(nobody)
  })
})
