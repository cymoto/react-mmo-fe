import { describe, expect, it } from 'vitest'
import { bossUnit, enemyUnit, withPercents } from '../enemyUnits'

describe('enemyUnit', () => {
  it('makes an enemy from its stat block at full HP', () => {
    const skeleton = enemyUnit('skeleton', 'e1', { x: 6, y: 1 })
    expect(skeleton).toMatchObject({ id: 'e1', side: 'enemy', kind: 'skeleton', name: 'Skeleton', tile: { x: 6, y: 1 } })
    expect(skeleton.hp).toBe(skeleton.maxHp)
  })

  it('gives the enemy an AI brain with its kind’s tags', () => {
    expect(enemyUnit('spearman', 'e1', { x: 6, y: 1 }).ai).toEqual({ archetype: 'guard', tags: ['guardian'], mode: 'attacking' })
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
