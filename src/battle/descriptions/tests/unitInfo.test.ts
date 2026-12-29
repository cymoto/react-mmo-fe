import { describe, expect, it } from 'vitest'
import { makeTestAdventurer } from '../../../heroes/tests/testAdventurer'
import { makeTestUnit } from '../../tests/testUnit'
import { enemyInfo, structureInfo, troopInfo, unitInfo } from '../unitInfo'
import { defaultCaptainUnit } from '../../boarding/deckCrew'
import { structureUnit } from '../../board/structures'
import { troopUnit } from '../../garrison/troops'

describe('unitInfo', () => {
  it('lists the weapon and armor with what they do', () => {
    const adventurer = makeTestAdventurer({ gear: { weapon: 'hunting-bow', armor: 'leather-armor' } })
    // The weapon shown is the one the unit holds right now.
    const info = unitInfo(adventurer, makeTestUnit({ weapon: 'hunting-bow' }))
    expect(info.weapon).toEqual({ id: 'hunting-bow', name: 'Hunting bow', detail: '+3 attack, range 2, uses 1 arrow per attack' })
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

  // Extra lines that show only while the unit has the thing: each row gives
  // the unit fields that turn the line on, and the line it should show.
  it.each([
    { label: 'Items', unit: { items: { potion: 2 } }, value: 'Potion ×2' },
    { label: 'Barrier', unit: { barrierTurns: 2 }, value: '-1 damage per hit, 2 turns left' },
    { label: 'Haste', unit: { hasteTurns: 2 }, value: '+2 move, 2 turns left' },
    { label: 'Haste', unit: { hasteTurns: 1 }, value: '+2 move, 1 turn left' },
    { label: 'Poisoned', unit: { maxHp: 20, poisonTurns: 3 }, value: '-2 HP each turn, 3 turns left' },
  ])('shows a $label line ($value) only while it applies', ({ label, unit, value }) => {
    expect(unitInfo(makeTestAdventurer(), makeTestUnit(unit)).battle).toContainEqual({ label, value })
    expect(unitInfo(makeTestAdventurer(), makeTestUnit({ items: {} })).battle.map((line) => line.label)).not.toContain(label)
  })

  it('counts Haste in the Move it shows', () => {
    expect(unitInfo(makeTestAdventurer(), makeTestUnit({ moveRange: 3, hasteTurns: 2 })).battle).toContainEqual({ label: 'Move', value: '5' })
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

describe('enemyInfo', () => {
  const skeleton = makeTestUnit({ id: 'e1', side: 'enemy', name: 'Skeleton', kind: 'skeleton', hp: 8, maxHp: 10, attack: 4, defense: 1 })

  it('gives the name, no level, and no gear or stats (enemies only have battle numbers)', () => {
    const info = enemyInfo(skeleton)
    expect(info.name).toBe('Skeleton')
    expect(info.level).toBeNull()
    expect(info.weapon).toBeNull()
    expect(info.armor).toBeNull()
    expect(info.stats).toEqual([])
  })

  it('shows the same battle numbers an adventurer gets', () => {
    expect(enemyInfo(skeleton).battle).toEqual(unitInfo(makeTestAdventurer(), skeleton).battle)
  })

  it('says what a special enemy’s ability does', () => {
    const wraith = { ...skeleton, ability: { kind: 'regenerate' as const, amount: 2 } }
    expect(enemyInfo(wraith).ability).toBe('Regenerates: heals 2 HP at the start of each of its turns')
    const lich = { ...skeleton, ability: { kind: 'lifeDrain' as const, range: 3, amount: 2 } }
    expect(enemyInfo(lich).ability).toBe('Life drain: instead of attacking, takes 2 HP from every hero within 3 squares and heals itself by the total')
    expect(enemyInfo(skeleton).ability).toBeNull()
  })

  it('lists the spells it can cast', () => {
    const priest = { ...skeleton, spells: ['heal' as const], divinity: 6, maxDivinity: 6 }
    expect(enemyInfo(priest).spells).toEqual([{ id: 'heal', name: 'Heal', school: 'miracle', cost: '3 Divinity', canCast: true, note: '' }])
  })
})

describe('troopInfo', () => {
  it("shows a troop's gear, its stats after gear, and its miracles", () => {
    const priest = troopUnit('priest', 2, 'troop-priest-1', { x: 0, y: 0 })
    const info = troopInfo(priest)!
    expect(info.name).toBe('Priest 1')
    expect(info.level).toBeNull()
    expect(info.weapon?.id).toBe('holy-mace')
    expect(info.armor?.id).toBe('cleric-robes')
    expect(info.stats.find((line) => line.label === 'Faith')?.value).toBe('6')
    expect(info.battle.find((line) => line.label === 'HP')?.value).toBe(`${priest.hp} / ${priest.maxHp}`)
    expect(info.spells.map((spell) => spell.id)).toEqual(['heal', 'barrier'])
  })

  it('shows the default captain too: his sword, battle numbers and his pistol and sword', () => {
    const info = troopInfo(defaultCaptainUnit('s1'))!
    expect(info).toMatchObject({ name: 'Captain', level: null, armor: null })
    expect(info.weapon?.id).toBe('short-sword')
    expect(info.ability).toMatch(/^Pistol and sword/)
    // His two weapons are two actions in the action menu: Shoot and Attack.
    expect(info.ability).toMatch(/Shoot/)
    expect(info.ability).toMatch(/Attack/)
  })

  it('is null for anyone who is not a troop', () => {
    expect(troopInfo(makeTestUnit({ id: 'a1' }))).toBeNull()
  })
})

describe('structureInfo', () => {
  it('says what a door is, with its HP', () => {
    const door = structureUnit('door', 'door-1', { x: 3, y: 2 }, 1)
    const info = structureInfo(door)
    expect(info.name).toBe('Gate door 1')
    expect(info.battle.map((line) => line.label)).toEqual(['HP', 'Defense'])
    expect(info.ability).toMatch(/break/i)
  })

  it('says losing the cart loses the battle', () => {
    expect(structureInfo(structureUnit('cart', 'cart', { x: 4, y: 2 })).ability).toMatch(/lost/i)
  })
})

describe('unitInfo spell notes for casting focus', () => {
  it('says a damage spell or heal is weak without the weapon that powers it', () => {
    const adventurer = makeTestAdventurer({ spells: ['firebolt', 'heal', 'barrier'] })
    const weak = makeTestUnit({ spells: ['firebolt', 'heal', 'barrier'], weakSchools: ['spell', 'miracle'] })
    expect(unitInfo(adventurer, weak).spells.map((spell) => spell.note)).toEqual([
      '25% strength: no Oak staff in hand',
      '25% strength: no Holy mace in hand',
      '',
    ])
  })

  it('says nothing when they hold the right weapon', () => {
    const adventurer = makeTestAdventurer({ spells: ['firebolt'] })
    expect(unitInfo(adventurer, makeTestUnit({ spells: ['firebolt'], weakSchools: ['miracle'] })).spells[0].note).toBe('')
  })
})
