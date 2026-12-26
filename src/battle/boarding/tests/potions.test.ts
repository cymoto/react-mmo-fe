import { describe, expect, it } from 'vitest'
import { AI_POTION_HP_SHARE, POTION_HEAL } from '../../../config/boarding'
import { findUnit } from '../../battleState'
import { makeTestBattle } from '../../tests/testBattle'
import { fixedDice } from '../../tests/testDice'
import { makeTestUnit } from '../../tests/testUnit'
import { enemyUsesPotion, potionTargets, usePotion } from '../potions'

// A rifleman with 2 potions, a hurt friend next to it, and an enemy far away.
const rifleman = makeTestUnit({ id: 'r1', name: 'Rifleman 1', tile: { x: 2, y: 2 }, potions: 2 })
const hurt = makeTestUnit({ id: 's1', name: 'Sailor 1', tile: { x: 3, y: 2 }, hp: 5, maxHp: 20 })
const enemy = makeTestUnit({ id: 'e1', side: 'enemy', name: 'Pirate', tile: { x: 7, y: 5 } })

describe('potionTargets', () => {
  it('lists the hurt allies right next to the rifleman, never itself, a full ally, one further away or an enemy', () => {
    const full = makeTestUnit({ id: 's2', tile: { x: 2, y: 1 } })
    const far = makeTestUnit({ id: 's3', tile: { x: 4, y: 2 }, hp: 3 })
    const besideEnemy = { ...enemy, id: 'e2', tile: { x: 1, y: 2 }, hp: 2 }
    const battle = makeTestBattle([{ ...rifleman, hp: 3 }, hurt, full, far, besideEnemy])
    expect(potionTargets(battle, findUnit(battle, 'r1')!).map((unit) => unit.id)).toEqual(['s1'])
  })

  it('is empty once the rifleman has no potions left (or never had any)', () => {
    expect(potionTargets(makeTestBattle([{ ...rifleman, potions: 0 }, hurt]), { ...rifleman, potions: 0 })).toEqual([])
    const plain = { ...rifleman, potions: undefined }
    expect(potionTargets(makeTestBattle([plain, hurt]), plain)).toEqual([])
  })
})

describe('usePotion', () => {
  it('heals the ally by POTION_HEAL, uses up one potion and the rifleman’s turn', () => {
    const battle = usePotion(makeTestBattle([rifleman, hurt, enemy]), 'r1', 's1', fixedDice(0.5))
    expect(findUnit(battle, 's1')!.hp).toBe(5 + POTION_HEAL)
    expect(findUnit(battle, 'r1')).toMatchObject({ potions: 1, acted: true })
    expect(battle.scenes.at(-1)).toMatchObject({ actorId: 'r1', results: [{ unitId: 's1', change: 'heal', amount: POTION_HEAL }] })
  })

  it('never heals past the most HP', () => {
    const scratched = { ...hurt, hp: 18 }
    const battle = usePotion(makeTestBattle([rifleman, scratched, enemy]), 'r1', 's1', fixedDice(0.5))
    expect(findUnit(battle, 's1')!.hp).toBe(20)
  })

  it('refuses when the target isn’t a potion target, or the rifleman has acted', () => {
    const apart = makeTestBattle([rifleman, { ...hurt, tile: { x: 5, y: 2 } }, enemy])
    expect(usePotion(apart, 'r1', 's1', fixedDice(0.5))).toBe(apart)
    const acted = makeTestBattle([{ ...rifleman, acted: true }, hurt, enemy])
    expect(usePotion(acted, 'r1', 's1', fixedDice(0.5))).toBe(acted)
  })
})

describe('enemyUsesPotion', () => {
  const pirate = makeTestUnit({ id: 'e1', side: 'enemy', name: 'Pirate rifleman', tile: { x: 2, y: 2 }, potions: 2 })
  const mate = makeTestUnit({ id: 'e2', side: 'enemy', name: 'Deckhand', tile: { x: 2, y: 3 }, hp: 10, maxHp: 20 })
  const hero = makeTestUnit({ id: 'a1', tile: { x: 7, y: 5 } })

  it('heals the most hurt ally next to it once that ally is down to AI_POTION_HP_SHARE of its HP', () => {
    expect(10 / 20).toBeLessThanOrEqual(AI_POTION_HP_SHARE)
    const battle = enemyUsesPotion(makeTestBattle([pirate, mate, hero]), 'e1')
    expect(findUnit(battle, 'e2')!.hp).toBe(10 + POTION_HEAL)
    expect(findUnit(battle, 'e1')!.potions).toBe(1)
  })

  it('keeps its potions while its allies are only a little hurt', () => {
    const battle = makeTestBattle([pirate, { ...mate, hp: 15 }, hero])
    expect(enemyUsesPotion(battle, 'e1')).toBe(battle)
  })
})
