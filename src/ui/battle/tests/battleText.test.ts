import { describe, expect, it } from 'vitest'
import { currentMoveRange } from '../../../battle/haste'
import { SPELLS } from '../../../battle/spells'
import type { BattleUnit } from '../../../battle/units'
import { gearInfo } from '../../../gear/gear'
import { enemyTurnOrderText, poolsText, resultText, spellButtonLabel, statusLine, supplyShortNote, switchWeaponLabel, unitTitle } from '../battleText'
import { testBattle, testEnemy, testUnit } from './fixtures'

const hero = testUnit()
const battle = testBattle([hero])

describe('statusLine', () => {
  it('says how the battle ended', () => {
    expect(statusLine(testBattle([hero], { result: 'won' }), { mode: { kind: 'idle' }, selected: undefined, arrow: [] })).toBe('Victory!')
    expect(statusLine(testBattle([hero], { result: 'lost' }), { mode: { kind: 'idle' }, selected: undefined, arrow: [] })).toBe('Defeat.')
  })

  it('asks for the arrows while a parry waits', () => {
    const parry = { attackerId: 'e1', targetId: 'a1', arrows: [], enemiesLeft: [], slow: false, shielded: false }
    expect(statusLine(testBattle([hero], { parry }), { mode: { kind: 'idle' }, selected: undefined, arrow: [] })).toMatch(/^Parry!/)
  })

  it('counts the steps on the arrow (not the tile the adventurer stands on)', () => {
    const arrow = [hero.tile, { x: 1, y: 0 }, { x: 2, y: 0 }]
    const line = statusLine(battle, { mode: { kind: 'moving', unit: 'a1', path: arrow }, selected: hero, arrow })
    expect(line).toBe(`Bo: 2 of ${currentMoveRange(hero)} moves. Click a blue tile to walk there.`)
  })

  it('says what to do with the menu up', () => {
    expect(statusLine(battle, { mode: { kind: 'acting', unit: 'a1' }, selected: hero, arrow: [] })).toBe('Bo: attack a red enemy, pick a spell, or wait.')
  })

  it('says who to click for an attack or a spell, and where to aim an aimed spell', () => {
    const attack = statusLine(battle, { mode: { kind: 'targeting', unit: 'a1', move: 'attack' }, selected: hero, arrow: [] })
    expect(attack).toBe('Bo: click who to attack.')
    const heal = statusLine(battle, { mode: { kind: 'targeting', unit: 'a1', move: 'heal' }, selected: hero, arrow: [] })
    expect(heal).toBe(`Bo: click who to cast ${SPELLS.heal.name} on.`)
    const fireball = statusLine(battle, { mode: { kind: 'targeting', unit: 'a1', move: 'fireball' }, selected: hero, arrow: [] })
    expect(fireball).toBe(`Bo: click an orange tile to aim ${SPELLS.fireball.name}. Red shows what it will hit.`)
  })

  it('explains the basics when nobody is picked', () => {
    expect(statusLine(battle, { mode: { kind: 'idle' }, selected: undefined, arrow: [] })).toBe(
      'Click an adventurer to move them, then act. Grey ones have acted this turn.',
    )
  })
})

describe('resultText', () => {
  it('writes each kind of change short', () => {
    expect(resultText({ unitId: 'a1', change: 'hit', amount: 5 })).toBe('-5')
    expect(resultText({ unitId: 'a1', change: 'heal', amount: 8 })).toBe('+8')
    expect(resultText({ unitId: 'a1', change: 'mp', amount: 3 })).toBe('-3 MP')
    expect(resultText({ unitId: 'a1', change: 'shield', amount: 0 })).toBe('Barrier')
    expect(resultText({ unitId: 'a1', change: 'haste', amount: 0 })).toBe('Haste')
    expect(resultText({ unitId: 'a1', change: 'dodge', amount: 0 })).toBe('Dodged')
  })
})

describe('poolsText', () => {
  it('shows only HP for someone with no MP or Divinity', () => {
    expect(poolsText(testUnit({ hp: 12, maxHp: 20 }))).toBe('HP 12 / 20')
  })

  it('adds MP and Divinity for those who have them', () => {
    const caster = testUnit({ hp: 12, maxHp: 20, mp: 3, maxMp: 6, divinity: 4, maxDivinity: 4 })
    expect(poolsText(caster)).toBe('HP 12 / 20 · MP 3 / 6 · Divinity 4 / 4')
  })
})

describe('enemyTurnOrderText', () => {
  it('numbers the living enemies in the order they act', () => {
    const enemies = [testEnemy({ id: 'e1', name: 'Skeleton' }), testEnemy({ id: 'e2', name: 'Bone hound', hp: 0 }), testEnemy({ id: 'e3', name: 'Abbot' })]
    expect(enemyTurnOrderText(testBattle([hero, ...enemies]))).toBe('1. Skeleton, 2. Abbot')
  })
})

describe('unitTitle', () => {
  it('shows HP, and a Barrier while one is up', () => {
    expect(unitTitle(testUnit({ hp: 7, maxHp: 20 }))).toBe('Bo: 7 / 20 HP')
    expect(unitTitle(testUnit({ hp: 7, maxHp: 20, barrierTurns: 2 }))).toBe('Bo: 7 / 20 HP, Barrier for 2 more turns')
  })
})

describe('the menu labels', () => {
  it('names what a spell costs and how it is paid', () => {
    expect(spellButtonLabel('fireball')).toBe(`${SPELLS.fireball.name} (${SPELLS.fireball.cost} MP)`)
    expect(spellButtonLabel('heal')).toBe(`${SPELLS.heal.name} (${SPELLS.heal.cost} Divinity)`)
  })

  it('names the weapon to switch to, or bare hands', () => {
    const withDagger = testUnit({ spareWeapon: { weapon: 'dagger' } as BattleUnit['spareWeapon'] })
    expect(switchWeaponLabel(withDagger)).toBe(`Switch to ${gearInfo('dagger').name}`)
    const emptyHand = testUnit({ spareWeapon: { weapon: null } as BattleUnit['spareWeapon'] })
    expect(switchWeaponLabel(emptyHand)).toBe('Switch to bare hands')
  })

  it('says what supply is short, only when it is', () => {
    const archer = testUnit({ ammo: { kind: 'arrows', perAttack: 1 } })
    const empty = testBattle([archer], { supplies: { gunpowder: 0, arrows: 0, reverence: 0, crystals: 0 } })
    expect(supplyShortNote(empty, archer, 'attack')).toBe('Needs 1 arrows')
    expect(supplyShortNote(testBattle([archer]), archer, 'attack')).toBeUndefined()
    expect(supplyShortNote(empty, hero, 'attack')).toBeUndefined()
  })
})
