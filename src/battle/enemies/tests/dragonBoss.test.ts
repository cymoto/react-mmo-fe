import { describe, expect, it } from 'vitest'
import { STORY } from '../../../quests/story/library'
import { BOSS_PICTURES, isEnemyKind, MINIONS_BY_TAG } from '../enemies'
import { enemyLineup } from '../../setup/enemyLineup'
import { bossUnit } from '../enemyUnits'

describe('Naeruhn, the dragon boss', () => {
  const dragon = bossUnit('Naeruhn', 3, 0, { x: 5, y: 2 })

  it('is drawn as a dragon, while the other villains keep the skeleton lord picture', () => {
    expect(BOSS_PICTURES.Naeruhn).toBe('dragon')
    expect(dragon.kind).toBe('dragon')
    expect(bossUnit('the Bone Abbot', 3, 0, { x: 5, y: 2 }).kind).toBe('boss')
  })

  it('has claws (a melee hit), the flame breath, and a boss’s counter attack', () => {
    expect(dragon.name).toBe('Naeruhn')
    expect(dragon.attackRange).toBe(1)
    expect(dragon.attackKind).toBe('physical')
    expect(dragon.ability).toEqual({ kind: 'flameBreath', size: 3 })
    expect(dragon.spellPower).toBeGreaterThan(0)
    expect(dragon.counterAttack).toBe(true)
  })

  it('is a quest villain tagged dragon, whose quests bring skeleton, golem or drake events', () => {
    expect(STORY.villains).toContain('Naeruhn')
    // The last tag picks the minions (see setup.ts), so it must be 'dragon'.
    expect(STORY.villainTags.Naeruhn.at(-1)).toBe('dragon')
    // Which events its quests can bring (see src/quests/story/forVillain.ts).
    expect(STORY.villainFamilies.Naeruhn).toEqual(['skeletons', 'golems', 'drakes'])
  })

  it('brings its own minions: only real enemy kinds, skeletons among them', () => {
    const lineup = enemyLineup(STORY.villainTags.Naeruhn, 3, {})
    expect(lineup).toHaveLength(4)
    expect(MINIONS_BY_TAG.dragon).toContain('skeleton')
    for (const kind of MINIONS_BY_TAG.dragon) expect(isEnemyKind(kind)).toBe(true)
  })
})
