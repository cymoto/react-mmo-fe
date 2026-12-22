import { describe, expect, it } from 'vitest'
import { SeededDice } from '../../core/random'
import { strike } from '../battleState'
import { runEnemyPhase } from '../enemyPhase'
import { answerParry, attackUnit } from '../playerTurn'
import { SCENES_KEPT, terrainAt } from '../scenes'
import { makeTestBattle } from './testBattle'
import { makeTestUnit } from './testUnit'

const hero = makeTestUnit({ id: 'a1', name: 'Mira', tile: { x: 0, y: 0 } })
const skeleton = makeTestUnit({ id: 'e1', side: 'enemy', name: 'Skeleton', tile: { x: 1, y: 0 }, resistance: 10 })
const dice = () => new SeededDice(3)

describe('fight scenes', () => {
  it('every normal attack adds a scene: attacker, defender, the terrain under the defender, and how it went', () => {
    const after = strike(makeTestBattle([hero, skeleton]), 'e1', 'a1', dice())
    expect(after.scenes).toEqual([{ id: 1, attackerId: 'e1', defenderId: 'a1', terrain: 'plains', outcome: 'hit', damage: 20 - after.units[0].hp }])
    expect(after.nextSceneId).toBe(2)
  })

  it('a dodged attack is a scene too', () => {
    // Dodging is a roll (at most 50%), so try seeds until one dodges.
    const quick = { ...hero, agility: 30 }
    const results = [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => strike(makeTestBattle([quick, skeleton]), 'e1', 'a1', new SeededDice(seed)))
    const dodged = results.find((after) => after.log.includes('Mira dodges Skeleton.'))!
    expect(dodged.scenes[0]).toMatchObject({ outcome: 'dodge', damage: 0 })
  })

  it('a hero attacking an enemy adds a scene with the hero as the attacker', () => {
    const after = attackUnit(makeTestBattle([hero, skeleton]), 'a1', 'e1', dice())
    expect(after.scenes[0]).toMatchObject({ attackerId: 'a1', defenderId: 'e1' })
  })

  it('a parried hit shows as the parry card, not as a second scene', () => {
    const guard = { ...hero, canParry: true }
    const paused = runEnemyPhase(makeTestBattle([guard, skeleton]), dice())
    expect(paused.parry).not.toBeNull()
    expect(paused.scenes).toEqual([])
    const missed = answerParry(paused, [], dice())
    expect(missed.scenes).toEqual([])
  })

  it('keeps only the last few scenes, so the save stays small', () => {
    let battle = makeTestBattle([{ ...hero, hp: 999, maxHp: 999 }, skeleton])
    for (let n = 0; n < SCENES_KEPT + 3; n++) battle = strike(battle, 'e1', 'a1', dice())
    expect(battle.scenes).toHaveLength(SCENES_KEPT)
    expect(battle.scenes[SCENES_KEPT - 1].id).toBe(SCENES_KEPT + 3)
  })

  it('names the terrain of a tile', () => {
    const map = { cols: 3, rows: 1, walls: [{ x: 1, y: 0 }], lakes: [{ x: 2, y: 0 }] }
    expect([0, 1, 2].map((x) => terrainAt(map, { x, y: 0 }))).toEqual(['plains', 'mountain', 'lake'])
  })
})
