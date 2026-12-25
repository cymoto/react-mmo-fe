/**
 * Every hero, troop and enemy carries exactly one weapon (n asked for it).
 * The small weapons that used to go in the secondary slot (parrying knife,
 * throwing knives, hand crossbow) are now ordinary main weapons.
 */
import { describe, expect, it } from 'vitest'
import { priced } from '../../config/economy'
import { LOCAL_PLAYER } from '../../core/actions'
import { applyAction } from '../../core/applyAction'
import { createNewGame, type GameState } from '../../core/gameState'
import { unitFromAdventurer } from '../../battle/party/adventurerUnit'
import { WEAPONS } from '../../config/weapons'
import { EQUIP_SLOTS, gearInfo, isEquipSlot, type GearId } from '../gear'
import { gearSection } from '../storeSections'
import { makeTestAdventurer } from '../../heroes/tests/testAdventurer'

const stats = { strength: 5, intelligence: 1, agility: 4, wisdom: 4, faith: 1, toughness: 3 }
const FORMER_SECONDARIES: GearId[] = ['parrying-knife', 'throwing-knives', 'hand-crossbow']

function gameWith(stash: string[]): GameState {
  return { ...createNewGame(0), adventurers: [makeTestAdventurer({ stats })], stash: stash as GameState['stash'] }
}

describe('one weapon each', () => {
  it('has only two slots: the weapon and the armor', () => {
    expect(EQUIP_SLOTS).toEqual(['weapon', 'armor'])
    expect(isEquipSlot('secondary')).toBe(false)
  })

  it('keeps the old secondary weapons as main weapons, with the same numbers', () => {
    for (const id of FORMER_SECONDARIES) {
      expect(id in WEAPONS).toBe(true)
      expect(gearInfo(id).slot).toBe('weapon')
    }
    expect(gearInfo('hand-crossbow')).toMatchObject({ price: priced(2_000), bonus: { attack: 2 }, range: 3 })
  })

  it('sorts them into the melee and ranged sections like any weapon', () => {
    expect(gearSection('parrying-knife')).toBe('melee')
    expect(gearSection('throwing-knives')).toBe('ranged')
    expect(gearSection('hand-crossbow')).toBe('ranged')
  })

  it('puts an old secondary weapon in the main weapon slot', () => {
    const after = applyAction(gameWith(['hand-crossbow']), { type: 'equipGear', adventurer: 'a1', item: 'hand-crossbow', player: LOCAL_PLAYER })
    expect(after.adventurers[0].gear).toEqual({ weapon: 'hand-crossbow', armor: null })
    expect(after.stash).toEqual([])
  })

  it('refuses an action that names the old secondary slot', () => {
    const game = gameWith(['hand-crossbow'])
    const equip = { type: 'equipGear', adventurer: 'a1', item: 'hand-crossbow', slot: 'secondary', player: LOCAL_PLAYER } as never
    expect(applyAction(game, equip)).toBe(game)
    const unequip = { type: 'unequipGear', adventurer: 'a1', slot: 'secondary', player: LOCAL_PLAYER } as never
    expect(applyAction(game, unequip)).toBe(game)
  })

  it('gives battle units no spare weapon to switch to', () => {
    const unit = unitFromAdventurer(makeTestAdventurer({ stats, gear: { weapon: 'short-sword', armor: null } }), 20, {}, { x: 0, y: 0 })
    expect(unit.weapon).toBe('short-sword')
    expect('spareWeapon' in unit).toBe(false)
  })

  it('ignores a switchWeapon action (there is nothing to switch to)', () => {
    const game = gameWith([])
    expect(applyAction(game, { type: 'switchWeapon', quest: 'q1', unit: 'a1', player: LOCAL_PLAYER } as never)).toBe(game)
  })
})
