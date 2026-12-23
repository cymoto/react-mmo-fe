import { describe, expect, it } from 'vitest'
import { makeTestAdventurer } from '../../heroes/tests/testAdventurer'
import { bossUnit, currentStance, enemyUnit, moveRangeFor, unitFromAdventurer, withPercents } from '../units'

const stats = { strength: 4, intelligence: 3, agility: 5, wisdom: 2, faith: 2, toughness: 3 }

describe('moveRangeFor', () => {
  it('is 3 tiles plus 1 for every 5 Agility', () => {
    expect(moveRangeFor(0)).toBe(3)
    expect(moveRangeFor(4)).toBe(3)
    expect(moveRangeFor(5)).toBe(4)
    expect(moveRangeFor(10)).toBe(5)
  })
})

describe('unitFromAdventurer', () => {
  const mira = makeTestAdventurer({ id: 'a1', name: 'Mira', stats, gear: { weapon: 'short-sword', armor: 'mage-robe' } })

  it('brings the adventurer in with their quest HP and full MP and Divinity', () => {
    const unit = unitFromAdventurer(mira, 12, {}, { x: 1, y: 2 })
    expect(unit).toMatchObject({ id: 'a1', side: 'party', name: 'Mira', hp: 12, tile: { x: 1, y: 2 } })
    expect(unit.maxMp).toBe(2 * 3 + 2)
    expect(unit.mp).toBe(unit.maxMp)
    expect(unit.divinity).toBe(4)
  })

  it('adds gear bonuses to the fighting numbers', () => {
    const unit = unitFromAdventurer(mira, 12, {}, { x: 0, y: 0 })
    // Short sword +3 attack; mage robe +1 armor and +2 spell power.
    expect(unit.attack).toBe(4 + 3)
    expect(unit.defense).toBe(3 + 1)
    expect(unit.spellPower).toBe(3 + 2)
    expect(unit.resistance).toBe(2)
    expect(unit.moveRange).toBe(4)
  })

  it('counts stat changes from the quest', () => {
    const unit = unitFromAdventurer(mira, 12, { strength: 2, agility: -1 }, { x: 0, y: 0 })
    expect(unit.attack).toBe(6 + 3)
    expect(unit.agility).toBe(4)
    expect(unit.moveRange).toBe(3)
  })

  it('shoots 2 tiles with a bow and hits 1 tile with anything else', () => {
    const archer = makeTestAdventurer({ stats, gear: { weapon: 'hunting-bow', armor: null } })
    expect(unitFromAdventurer(archer, 10, {}, { x: 0, y: 0 }).attackRange).toBe(2)
    expect(unitFromAdventurer(mira, 10, {}, { x: 0, y: 0 }).attackRange).toBe(1)
  })

  it('casts the spells they learned, as long as their Agility after armor is high enough', () => {
    const learned = { ...mira, spells: ['firebolt' as const, 'heal' as const] }
    expect(unitFromAdventurer(learned, 10, {}, { x: 0, y: 0 }).spells).toEqual(['firebolt', 'heal'])
    const armored = { ...learned, stats: { ...stats, agility: 3 }, gear: { weapon: null, armor: 'chain-mail' as const } }
    expect(unitFromAdventurer(armored, 10, {}, { x: 0, y: 0 }).spells).toEqual(['heal'])
    expect(unitFromAdventurer(makeTestAdventurer({ stats }), 10, {}, { x: 0, y: 0 }).spells).toEqual([])
  })

  it('armor’s Agility cost lowers dodging and walking', () => {
    const knight = makeTestAdventurer({ stats: { ...stats, agility: 5 }, gear: { weapon: null, armor: 'chain-mail' } })
    const unit = unitFromAdventurer(knight, 10, {}, { x: 0, y: 0 })
    expect(unit.agility).toBe(5 - 3)
    expect(unit.moveRange).toBe(3)
  })

  it('robes raise the stat they give: scholar robes add Intelligence, so more MP and spell power', () => {
    const scholar = makeTestAdventurer({ stats, gear: { weapon: null, armor: 'scholar-robes' } })
    const unit = unitFromAdventurer(scholar, 10, {}, { x: 0, y: 0 })
    expect(unit.maxMp).toBe(2 * (3 + 2) + 2)
    expect(unit.spellPower).toBe(3 + 2)
  })

  it('a dagger hits with Agility instead of Strength', () => {
    const rogue = makeTestAdventurer({ stats, gear: { weapon: 'dagger', armor: null } })
    expect(unitFromAdventurer(rogue, 10, {}, { x: 0, y: 0 }).attack).toBe(5 + 2)
  })

  it('a lance and shield lets them parry; a musket reaches 4 tiles but can’t move and shoot', () => {
    const guard = makeTestAdventurer({ stats, gear: { weapon: 'lance-and-shield', armor: null } })
    expect(unitFromAdventurer(guard, 10, {}, { x: 0, y: 0 })).toMatchObject({ canParry: true, cantMoveAndShoot: false })
    const gunner = makeTestAdventurer({ stats, gear: { weapon: 'musket', armor: null } })
    expect(unitFromAdventurer(gunner, 10, {}, { x: 0, y: 0 })).toMatchObject({ canParry: false, cantMoveAndShoot: true, attackRange: 4 })
  })
})

describe('enemyUnit', () => {
  it('makes an enemy from its stat block at full HP', () => {
    const skeleton = enemyUnit('skeleton', 'e1', { x: 6, y: 1 })
    expect(skeleton).toMatchObject({ id: 'e1', side: 'enemy', kind: 'skeleton', name: 'Skeleton', tile: { x: 6, y: 1 } })
    expect(skeleton.hp).toBe(skeleton.maxHp)
  })

  it('gives the enemy an AI brain with its kind’s tags', () => {
    expect(enemyUnit('spearman', 'e1', { x: 6, y: 1 }).ai).toEqual({ tags: ['guardian'], mode: 'attacking' })
    expect(enemyUnit('grave_worm', 'e2', { x: 6, y: 2 }).ai?.mode).toBe('waiting')
  })
})

describe('bossUnit', () => {
  it('names the boss after the villain and gives it more HP for a bigger party', () => {
    const small = bossUnit('the Bone Abbot', 1, 0, { x: 7, y: 2 })
    const big = bossUnit('the Bone Abbot', 4, 0, { x: 7, y: 2 })
    expect(small).toMatchObject({ id: 'boss', kind: 'boss', name: 'The Bone Abbot', side: 'enemy' })
    expect(big.maxHp).toBeGreaterThan(small.maxHp)
  })

  it('changes the boss’s HP by the percent quest events gave', () => {
    const plain = bossUnit('Lady Marrow', 2, 0, { x: 7, y: 2 })
    const weaker = bossUnit('Lady Marrow', 2, -20, { x: 7, y: 2 })
    expect(weaker.maxHp).toBe(Math.round(plain.maxHp * 0.8))
    expect(weaker.hp).toBe(weaker.maxHp)
  })

  it('gives the boss the villain’s AI tags, so guardians protect a frail caster boss', () => {
    expect(bossUnit('Lady Marrow', 2, 0, { x: 7, y: 2 }).ai?.tags).toContain('vulnerable')
    expect(bossUnit('the Bone Abbot', 2, 0, { x: 7, y: 2 }).ai?.tags).toEqual(['brute'])
  })
})

describe('withPercents', () => {
  const skeleton = enemyUnit('skeleton', 'e1', { x: 6, y: 1 })

  it('changes HP (full), attack and spell power by the percents, rounded', () => {
    const tougher = withPercents({ ...skeleton, hp: 1, maxHp: 10, attack: 5, spellPower: 2 }, 20, -40)
    expect(tougher).toMatchObject({ hp: 12, maxHp: 12, attack: 3, spellPower: 1 })
  })

  it('keeps HP at least 1 and attack at least 0', () => {
    const weakest = withPercents(skeleton, -100, -200)
    expect(weakest).toMatchObject({ hp: 1, maxHp: 1, attack: 0, spellPower: 0 })
  })
})

describe('bossUnit HP', () => {
  it('is never below 1, however much quest events weaken the boss', () => {
    expect(bossUnit('the Bone Abbot', 1, -100, { x: 7, y: 2 }).hp).toBe(1)
  })
})

describe('currentStance', () => {
  it('holds every weapon-made number of the unit, so a switch can put them away', () => {
    const archer = unitFromAdventurer(
      makeTestAdventurer({ stats: { ...stats, agility: 5 }, gear: { weapon: 'hunting-bow', armor: null, secondary: null } }),
      20,
      {},
      { x: 0, y: 0 },
    )
    expect(currentStance(archer)).toEqual({
      weapon: 'hunting-bow',
      attack: archer.attack,
      spellPower: archer.spellPower,
      miraclePower: archer.miraclePower,
      defense: archer.defense,
      attackRange: 2,
      minAttackRange: 1,
      arcs: false,
      noDodge: false,
      ammo: { kind: 'arrows', perAttack: 1 },
      canParry: false,
      counterAttack: false,
      cantMoveAndShoot: false,
    })
  })
})

describe('challenge rating', () => {
  it('builds an enemy at CR 1 when no CR is given', () => {
    expect(enemyUnit('skeleton', 'e1', { x: 6, y: 1 }, 1)).toEqual(enemyUnit('skeleton', 'e1', { x: 6, y: 1 }))
  })

  it('makes an enemy tougher at a higher CR, starting at full HP', () => {
    const tougher = enemyUnit('skeleton', 'e1', { x: 6, y: 1 }, 3)
    expect([tougher.hp, tougher.maxHp, tougher.attack, tougher.defense]).toEqual([24, 24, 5, 2])
  })

  it('grows the boss with the CR before quest events change its HP', () => {
    // CR 1: 14 + 8 for one adventurer = 22 HP. CR 3 doubles it to 44, then -50% leaves 22.
    expect(bossUnit('the Bone Abbot', 1, 0, { x: 7, y: 2 }, 3).maxHp).toBe(44)
    expect(bossUnit('the Bone Abbot', 1, -50, { x: 7, y: 2 }, 3).maxHp).toBe(22)
    expect(bossUnit('the Bone Abbot', 1, 0, { x: 7, y: 2 }, 3).attack).toBe(6)
    expect(bossUnit('the Bone Abbot', 1, 0, { x: 7, y: 2 }, 1)).toEqual(bossUnit('the Bone Abbot', 1, 0, { x: 7, y: 2 }))
  })
})
