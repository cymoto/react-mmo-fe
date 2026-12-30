/**
 * Using items in battle (items/battleItems.ts): a potion on yourself or someone right
 * next to you, which doesn't end your go, and the enemies' potions (pirate riflemen).
 */
import { describe, expect, it } from 'vitest'
import { AI_POTION_HP_SHARE, ITEMS } from '../../config/items'
import { findUnit } from '../../battle/battleState'
import { makeTestBattle } from '../../battle/tests/testBattle'
import { makeTestUnit } from '../../battle/tests/testUnit'
import { enemyUsesPotion, itemTargets, itemUsedIn, noTargetReason, useItem } from '../battleItems'

const HEAL = ITEMS.potion.amount

// A hero with 2 potions, a hurt friend next to them, and an enemy far away.
const hero = makeTestUnit({ id: 'a1', name: 'Mira', tile: { x: 2, y: 2 }, items: { potion: 2 } })
const hurt = makeTestUnit({ id: 'a2', name: 'Bran', tile: { x: 3, y: 2 }, hp: 5, maxHp: 20 })
const enemy = makeTestUnit({ id: 'e1', side: 'enemy', name: 'Pirate', tile: { x: 7, y: 5 } })

describe('itemTargets', () => {
  it('lists the hurt allies within the potion’s reach of 1, the unit itself included when it’s hurt', () => {
    const full = makeTestUnit({ id: 'a3', tile: { x: 2, y: 1 } })
    const far = makeTestUnit({ id: 'a4', tile: { x: 4, y: 2 }, hp: 3 })
    const besideEnemy = { ...enemy, id: 'e2', tile: { x: 1, y: 2 }, hp: 2 }
    const battle = makeTestBattle([{ ...hero, hp: 3 }, hurt, full, far, besideEnemy])
    expect(itemTargets(battle, findUnit(battle, 'a1')!, 'potion').map((unit) => unit.id)).toEqual(['a1', 'a2'])
  })

  it('is empty without the item (or any items at all), or for a fallen unit', () => {
    const none = { ...hero, items: {} }
    expect(itemTargets(makeTestBattle([none, hurt]), none, 'potion')).toEqual([])
    const plain = { ...hero, items: undefined }
    expect(itemTargets(makeTestBattle([plain, hurt]), plain, 'potion')).toEqual([])
    const fallen = { ...hero, hp: 0 }
    expect(itemTargets(makeTestBattle([fallen, hurt]), fallen, 'potion')).toEqual([])
  })
})

describe('useItem', () => {
  it('heals the ally by the potion’s heal (n: 5) and uses up one potion, with a fight scene', () => {
    const battle = useItem(makeTestBattle([hero, hurt, enemy]), 'a1', 'potion', 'a2')
    expect(HEAL).toBe(5)
    expect(findUnit(battle, 'a2')!.hp).toBe(5 + HEAL)
    expect(findUnit(battle, 'a1')!.items).toEqual({ potion: 1 })
    expect(battle.scenes.at(-1)).toMatchObject({ actorId: 'a1', results: [{ unitId: 'a2', change: 'heal', amount: HEAL }] })
    expect(battle.log.at(-1)).toBe('Mira uses a potion on Bran (+5 HP).')
  })

  it('does not end their go: they can still walk back, attack or use another', () => {
    const walked = { ...hero, moved: true, movedFrom: { x: 1, y: 2 } }
    const battle = useItem(makeTestBattle([walked, hurt, enemy]), 'a1', 'potion', 'a2')
    expect(findUnit(battle, 'a1')).toMatchObject({ moved: true, acted: false, movedFrom: { x: 1, y: 2 } })
    expect(findUnit(useItem(battle, 'a1', 'potion', 'a2'), 'a1')!.items).toEqual({})
  })

  it('works on themselves, and the last one leaves their bag empty', () => {
    const battle = useItem(makeTestBattle([{ ...hero, hp: 4, items: { potion: 1 } }, enemy]), 'a1', 'potion', 'a1')
    expect(findUnit(battle, 'a1')).toMatchObject({ hp: 4 + HEAL, items: {} })
    expect(battle.log.at(-1)).toBe('Mira uses a potion (+5 HP).')
  })

  it('never heals past the most HP', () => {
    const battle = useItem(makeTestBattle([hero, { ...hurt, hp: 18 }, enemy]), 'a1', 'potion', 'a2')
    expect(findUnit(battle, 'a2')!.hp).toBe(20)
  })

  it('refuses a made-up item, a target out of reach, a unit that has acted, or an enemy’s go', () => {
    const fresh = makeTestBattle([hero, hurt, enemy])
    expect(useItem(fresh, 'a1', 'elixir', 'a2')).toBe(fresh)
    const apart = makeTestBattle([hero, { ...hurt, tile: { x: 5, y: 2 } }, enemy])
    expect(useItem(apart, 'a1', 'potion', 'a2')).toBe(apart)
    const acted = makeTestBattle([{ ...hero, acted: true }, hurt, enemy])
    expect(useItem(acted, 'a1', 'potion', 'a2')).toBe(acted)
    const pirate = makeTestBattle([hero, { ...enemy, tile: { x: 3, y: 3 }, items: { potion: 1 }, hp: 2 }])
    expect(useItem(pirate, 'e1', 'potion', 'e1')).toBe(pirate)
  })
})

describe('holy water and the mana potion', () => {
  // A priest low on Divinity and a mage low on MP next to the hero, who carries one of each.
  const carrier = { ...hero, items: { holyWater: 2, manaPotion: 2 } }
  const priest = makeTestUnit({ id: 'a2', name: 'Bran', tile: { x: 3, y: 2 }, divinity: 1, maxDivinity: 10, mp: 0, maxMp: 0 })
  const mage = makeTestUnit({ id: 'a3', name: 'Ena', tile: { x: 2, y: 3 }, mp: 2, maxMp: 10, divinity: 0, maxDivinity: 0 })
  const battle = makeTestBattle([{ ...carrier, mp: 10, maxMp: 10, divinity: 10, maxDivinity: 10 }, priest, mage, enemy])

  it('holy water restores 5 Divinity (n), never past the most, with a fight scene', () => {
    expect(ITEMS.holyWater.amount).toBe(5)
    const after = useItem(battle, 'a1', 'holyWater', 'a2')
    expect(findUnit(after, 'a2')!.divinity).toBe(6)
    expect(findUnit(after, 'a1')!.items).toEqual({ holyWater: 1, manaPotion: 2 })
    expect(after.scenes.at(-1)).toMatchObject({ actorId: 'a1', action: 'uses holy water', results: [{ unitId: 'a2', change: 'divinityUp', amount: 5 }] })
    expect(after.log.at(-1)).toBe('Mira uses holy water on Bran (+5 Divinity).')
    const nearlyFull = makeTestBattle([carrier, { ...priest, divinity: 8 }, enemy])
    expect(findUnit(useItem(nearlyFull, 'a1', 'holyWater', 'a2'), 'a2')!.divinity).toBe(10)
  })

  it('the mana potion restores 5 MP (n), never past the most, with a fight scene', () => {
    expect(ITEMS.manaPotion.amount).toBe(5)
    const after = useItem(battle, 'a1', 'manaPotion', 'a3')
    expect(findUnit(after, 'a3')!.mp).toBe(7)
    expect(after.scenes.at(-1)).toMatchObject({ action: 'uses a mana potion', results: [{ unitId: 'a3', change: 'mpUp', amount: 5 }] })
    expect(after.log.at(-1)).toBe('Mira uses a mana potion on Ena (+5 MP).')
    const nearlyFull = makeTestBattle([carrier, { ...mage, mp: 9 }, enemy])
    expect(findUnit(useItem(nearlyFull, 'a1', 'manaPotion', 'a3'), 'a3')!.mp).toBe(10)
  })

  it('only goes on someone with that pool who is below its most: no Divinity (no faith) or no MP (no magic) can’t be picked', () => {
    expect(itemTargets(battle, findUnit(battle, 'a1')!, 'holyWater').map((unit) => unit.id)).toEqual(['a2'])
    expect(itemTargets(battle, findUnit(battle, 'a1')!, 'manaPotion').map((unit) => unit.id)).toEqual(['a3'])
    expect(useItem(battle, 'a1', 'holyWater', 'a3')).toBe(battle)
    expect(useItem(battle, 'a1', 'manaPotion', 'a2')).toBe(battle)
  })

  it('reads back which item a scene used, so its picture shows over the one using it', () => {
    expect(itemUsedIn('uses holy water')).toBe('holyWater')
    expect(itemUsedIn('uses a mana potion')).toBe('manaPotion')
  })

  it('says why an item has nobody to go on', () => {
    expect(noTargetReason('potion')).toBe('Nobody hurt in reach')
    expect(noTargetReason('holyWater')).toBe('Nobody low on Divinity in reach')
    expect(noTargetReason('manaPotion')).toBe('Nobody low on MP in reach')
  })
})

describe('enemyUsesPotion', () => {
  const pirate = makeTestUnit({ id: 'e1', side: 'enemy', name: 'Pirate rifleman', tile: { x: 2, y: 2 }, items: { potion: 2 } })
  const mate = makeTestUnit({ id: 'e2', side: 'enemy', name: 'Deckhand', tile: { x: 2, y: 3 }, hp: 10, maxHp: 20 })
  const foe = makeTestUnit({ id: 'a1', tile: { x: 7, y: 5 } })

  it('heals the most hurt ally in reach once it’s down to AI_POTION_HP_SHARE of its HP, and its go isn’t over', () => {
    expect(10 / 20).toBeLessThanOrEqual(AI_POTION_HP_SHARE)
    const battle = enemyUsesPotion(makeTestBattle([pirate, mate, foe]), 'e1')
    expect(findUnit(battle, 'e2')!.hp).toBe(10 + HEAL)
    expect(findUnit(battle, 'e1')).toMatchObject({ items: { potion: 1 }, moved: false, acted: false })
  })

  it('can heal itself', () => {
    const battle = enemyUsesPotion(makeTestBattle([{ ...pirate, hp: 3 }, foe]), 'e1')
    expect(findUnit(battle, 'e1')).toMatchObject({ hp: 3 + HEAL, items: { potion: 1 } })
  })

  it('keeps its potions while its allies are only a little hurt', () => {
    const battle = makeTestBattle([pirate, { ...mate, hp: 15 }, foe])
    expect(enemyUsesPotion(battle, 'e1')).toBe(battle)
  })
})

describe('itemUsedIn', () => {
  it('reads which item a fight scene’s action used (the card shows its picture over the one using it)', () => {
    const battle = useItem(makeTestBattle([hero, hurt, enemy]), 'a1', 'potion', 'a2')
    expect(itemUsedIn(battle.scenes.at(-1)!.action)).toBe('potion')
  })

  it('reads an enemy’s potion too', () => {
    const pirate = { ...enemy, items: { potion: 1 } }
    const mate = { ...enemy, id: 'e2', tile: { x: 7, y: 4 }, hp: 2, maxHp: 20 }
    const battle = enemyUsesPotion(makeTestBattle([hero, pirate, mate]), 'e1')
    expect(itemUsedIn(battle.scenes.at(-1)!.action)).toBe('potion')
  })

  it('is null for anything that isn’t an item (an attack, a spell)', () => {
    expect(itemUsedIn('attacks')).toBeNull()
    expect(itemUsedIn('casts Heal')).toBeNull()
  })
})
