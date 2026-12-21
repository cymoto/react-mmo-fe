import { describe, expect, it } from 'vitest'
import { makeTestAdventurer } from '../testAdventurer'
import { makeTestUnit } from './testUnit'
import { unitInfo } from './unitInfo'

describe('unitInfo', () => {
  it('lists the weapon and armor with what they do', () => {
    const adventurer = makeTestAdventurer({ gear: { weapon: 'hunting-bow', armor: 'leather-armor' } })
    const info = unitInfo(adventurer, makeTestUnit())
    expect(info.weapon).toEqual({ id: 'hunting-bow', name: 'Hunting bow', detail: '+3 attack, range 2' })
    expect(info.armor).toEqual({ id: 'leather-armor', name: 'Leather armor', detail: '+2 armor, light armor, -1 Agility' })
  })

  it('gives null for an empty slot', () => {
    const info = unitInfo(makeTestAdventurer(), makeTestUnit())
    expect(info.weapon).toBeNull()
    expect(info.armor).toBeNull()
  })

  it('shows the stats after gear (a robe raises one, armor takes Agility away)', () => {
    const stats = { ...makeTestAdventurer().stats, faith: 3, agility: 4 }
    const robed = unitInfo(makeTestAdventurer({ stats, gear: { weapon: null, armor: 'cleric-robes' } }), makeTestUnit())
    expect(robed.stats.find((line) => line.label === 'Faith')?.value).toBe('5')
    expect(robed.stats.map((line) => line.label)).toEqual(['Strength', 'Intelligence', 'Agility', 'Wisdom', 'Faith', 'Toughness'])
  })

  it('shows the battle numbers from the unit', () => {
    const unit = makeTestUnit({ hp: 12, maxHp: 20, mp: 3, maxMp: 6, attack: 5, defense: 2, moveRange: 4, attackRange: 2 })
    const info = unitInfo(makeTestAdventurer(), unit)
    expect(info.battle).toEqual([
      { label: 'HP', value: '12 / 20' },
      { label: 'MP', value: '3 / 6' },
      { label: 'Attack', value: '5' },
      { label: 'Defense', value: '2' },
      { label: 'Move', value: '4' },
      { label: 'Range', value: '2' },
    ])
  })

  it('leaves out MP and Divinity when the unit has none', () => {
    const info = unitInfo(makeTestAdventurer(), makeTestUnit({ maxMp: 0, maxDivinity: 0 }))
    expect(info.battle.map((line) => line.label)).not.toContain('MP')
    expect(info.battle.map((line) => line.label)).not.toContain('Divinity')
  })

  it('lists learned spells and miracles, and says which ones armor stops them casting', () => {
    const adventurer = makeTestAdventurer({ spells: ['firebolt', 'heal'] })
    // Only Heal made it into the unit: Firebolt needs 3 Agility to cast.
    const info = unitInfo(adventurer, makeTestUnit({ spells: ['heal'] }))
    expect(info.spells).toEqual([
      { id: 'firebolt', name: 'Firebolt', school: 'spell', cost: '3 MP', canCast: false, note: 'Needs 3 Agility to cast' },
      { id: 'heal', name: 'Heal', school: 'miracle', cost: '3 Divinity', canCast: true, note: '' },
    ])
  })

  it('gives the name and level', () => {
    const info = unitInfo(makeTestAdventurer({ name: 'Mira', level: 3 }), makeTestUnit())
    expect(info.name).toBe('Mira')
    expect(info.level).toBe(3)
  })
})
