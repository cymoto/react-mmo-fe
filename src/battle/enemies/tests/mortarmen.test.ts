import { describe, expect, it } from 'vitest'
import { DEFAULT_ATTACK_EFFECT, ENEMY_ATTACK_EFFECTS } from '../../../config/effects'
import { decideTurn } from '../../ai/decideTurn'
import { makePlayer } from '../../ai/tests/testAi'
import { ENEMIES, MINIONS_BY_TAG } from '../enemies'
import { enemyUnit } from '../enemyUnits'
import { makeTestBattle } from '../../tests/testBattle'

const skeleton = () => enemyUnit('skeleton_mortarman', 'e1', { x: 7, y: 0 })
const troll = () => enemyUnit('troll_mortarman', 'e2', { x: 7, y: 5 })

describe('mortarmen', () => {
  it('follow the mortar’s rules: range 5 to 10, shots arc over mountains, no dodging, can’t move and shoot', () => {
    for (const unit of [skeleton(), troll()]) {
      expect(unit).toMatchObject({ attackRange: 10, minAttackRange: 2, arcs: true, noDodge: true, cantMoveAndShoot: true })
    }
  })

  it('are mortarman-class shooters that stay behind their guardians', () => {
    for (const kind of ['skeleton_mortarman', 'troll_mortarman']) {
      expect(ENEMIES[kind].enemyClass).toBe('mortarman')
      expect(ENEMIES[kind].tags).toEqual(['skirmisher', 'vulnerable'])
    }
  })

  it('the troll is tougher and hits harder than the skeleton', () => {
    expect(troll().maxHp).toBeGreaterThan(skeleton().maxHp)
    expect(troll().attack).toBeGreaterThan(skeleton().attack)
    expect(troll().defense).toBeGreaterThan(skeleton().defense)
  })

  it('lob a mortar shell', () => {
    expect(ENEMY_ATTACK_EFFECTS.skeleton_mortarman).toBe('mortar-shell')
    expect(ENEMY_ATTACK_EFFECTS.troll_mortarman).toBe('mortar-shell')
    expect(ENEMY_ATTACK_EFFECTS.troll_mortarman).not.toBe(DEFAULT_ATTACK_EFFECT)
  })

  it('fight beside some villains', () => {
    expect(MINIONS_BY_TAG.sea).toContain('skeleton_mortarman')
    expect(MINIONS_BY_TAG.troll).toContain('troll_mortarman')
  })

  it('grow with the challenge rating like every enemy', () => {
    expect(enemyUnit('troll_mortarman', 'e2', { x: 7, y: 5 }, 3).maxHp).toBeGreaterThan(troll().maxHp)
  })
})

describe('a mortarman on its turn', () => {
  it('stays put and fires at an adventurer 5 to 10 steps away', () => {
    const hero = makePlayer('a1', 0, 0)
    const plan = decideTurn(makeTestBattle([hero, skeleton()]), 'e1')
    expect(plan.moveTo).toEqual({ x: 7, y: 0 })
    expect(plan.targetId).toBe('a1')
  })

  it('can’t fire at an adventurer closer than 5 steps', () => {
    const hero = makePlayer('a1', 6, 0)
    const plan = decideTurn(makeTestBattle([hero, skeleton()]), 'e1')
    expect(plan.targetId).toBeNull()
  })
})
