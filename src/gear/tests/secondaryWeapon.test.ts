import { describe, expect, it } from 'vitest'
import { LOCAL_PLAYER } from '../../core/actions'
import { applyAction } from '../../core/applyAction'
import { switchWeapon } from '../../battle/playerTurn'
import { findUnit } from '../../battle/battleState'
import { makeTestBattle } from '../../battle/tests/testBattle'
import { unitFromAdventurer } from '../../battle/units'
import { createNewGame, type GameState } from '../../core/gameState'
import { attackPower, equippedItems, gearInfo, SECONDARY_IDS } from '../gear'
import { makeTestAdventurer } from '../../heroes/tests/testAdventurer'

const stats = { strength: 5, intelligence: 1, agility: 4, wisdom: 4, faith: 1, toughness: 3 }
const archer = makeTestAdventurer({ stats, gear: { weapon: 'short-sword', armor: null, secondary: 'hand-crossbow' } })

function gameWith(stash: string[]): GameState {
  return { ...createNewGame(0), adventurers: [makeTestAdventurer({ stats })], stash: stash as GameState['stash'] }
}
const equipSecondary = (item: string) => ({ type: 'equipGear', adventurer: 'a1', item, slot: 'secondary', player: LOCAL_PLAYER }) as const

describe('equipping a secondary weapon', () => {
  it('puts a weapon from the stash in the secondary slot', () => {
    const after = applyAction(gameWith(['hand-crossbow']), equipSecondary('hand-crossbow'))
    expect(after.adventurers[0].gear.secondary).toBe('hand-crossbow')
    expect(after.stash).toEqual([])
  })

  it('swaps out what was in the secondary slot, back to the stash', () => {
    const game = { ...gameWith(['throwing-knives']), adventurers: [{ ...archer }] }
    const after = applyAction(game, equipSecondary('throwing-knives'))
    expect(after.adventurers[0].gear.secondary).toBe('throwing-knives')
    expect(after.stash).toEqual(['hand-crossbow'])
  })

  it('takes only weapons', () => {
    const game = gameWith(['leather-armor'])
    expect(applyAction(game, equipSecondary('leather-armor'))).toBe(game)
  })

  it('takes only secondary weapons: a main weapon can’t go there', () => {
    const game = gameWith(['hunting-bow'])
    expect(applyAction(game, equipSecondary('hunting-bow'))).toBe(game)
  })

  it('a secondary weapon goes in the secondary slot even when no slot is named, never in the main one', () => {
    const after = applyAction(gameWith(['parrying-knife']), { type: 'equipGear', adventurer: 'a1', item: 'parrying-knife', player: LOCAL_PLAYER })
    expect(after.adventurers[0].gear).toMatchObject({ weapon: null, secondary: 'parrying-knife' })
    const asMain = { type: 'equipGear', adventurer: 'a1', item: 'parrying-knife', slot: 'weapon', player: LOCAL_PLAYER } as const
    const game = gameWith(['parrying-knife'])
    expect(applyAction(game, asMain)).toBe(game)
  })

  it('the secondary weapons are weak: each adds less attack than any main weapon but the club', () => {
    for (const id of SECONDARY_IDS) expect(gearInfo(id).bonus.attack ?? 0).toBeLessThanOrEqual(2)
    expect(SECONDARY_IDS).toEqual(['parrying-knife', 'throwing-knives', 'hand-crossbow'])
  })

  it('can be taken off again', () => {
    const game = { ...gameWith([]), adventurers: [{ ...archer }] }
    const after = applyAction(game, { type: 'unequipGear', adventurer: 'a1', slot: 'secondary', player: LOCAL_PLAYER })
    expect(after.adventurers[0].gear.secondary).toBeNull()
    expect(after.stash).toEqual(['hand-crossbow'])
  })

  it('the secondary weapon adds nothing until it’s switched to in battle', () => {
    const swordOnly = makeTestAdventurer({ stats, gear: { weapon: 'short-sword', armor: null } })
    expect(attackPower(archer)).toBe(attackPower(swordOnly))
    expect(equippedItems(archer)).toContain('hand-crossbow')
  })
})

describe('switching weapons in battle', () => {
  const unit = unitFromAdventurer(archer, 20, {}, { x: 0, y: 0 })

  it('starts with the main weapon and keeps the other ready', () => {
    expect(unit.weapon).toBe('short-sword')
    expect(unit.attackRange).toBe(1)
    expect(unit.spareWeapon?.weapon).toBe('hand-crossbow')
  })

  it('switching takes no action and swaps the weapon’s numbers in', () => {
    const after = switchWeapon(makeTestBattle([unit]), 'a1')
    const switched = findUnit(after, 'a1')!
    expect(switched.weapon).toBe('hand-crossbow')
    expect(switched.attackRange).toBe(3)
    expect(switched.ammo).toEqual({ kind: 'arrows', perAttack: 1 })
    expect(switched.acted).toBe(false)
    expect(switched.spareWeapon?.weapon).toBe('short-sword')
    expect(findUnit(switchWeapon(after, 'a1'), 'a1')!.weapon).toBe('short-sword')
  })

  it('can’t switch after acting, or with no secondary weapon', () => {
    const acted = makeTestBattle([{ ...unit, acted: true }])
    expect(switchWeapon(acted, 'a1')).toBe(acted)
    const plain = makeTestBattle([unitFromAdventurer(makeTestAdventurer(), 20, {}, { x: 0, y: 0 })])
    expect(switchWeapon(plain, 'a1')).toBe(plain)
  })
})
