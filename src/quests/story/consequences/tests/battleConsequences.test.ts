import { describe, expect, it } from 'vitest'
import { makeTestAdventurer } from '../../../../heroes/tests/testAdventurer'
import { ENEMIES } from '../../../../config/enemies'
import { removeLine, spawnLine } from '../battleConsequences'
import { runSteps } from '../../effects'
import { makeTestContext } from '../../tests/testContext'

const mira = makeTestAdventurer({ id: 'a1', name: 'Mira' })

describe('more and fewer enemies', () => {
  it('spawn and remove write the change down and tell the player', () => {
    const ctx = makeTestContext([mira])
    runSteps([{ spawn: 'skeleton' }, { spawn: 'bone_hound', count: 2 }, { remove: 'skeleton', count: 1 }, { remove: 'skeleton_archer', count: 2 }], ctx)
    expect(ctx.run.nextFight.enemies).toEqual({ skeleton: 0, bone_hound: 2, skeleton_archer: -2 })
    expect(ctx.lines).toEqual([
      'One more enemy in the next battle (Skeleton).',
      '2 more enemies in the next battle (Bone hound ×2).',
      'One fewer enemy in the next battle.',
      '2 fewer enemies in the next battle.',
    ])
  })
})

describe('tougher and weaker enemies', () => {
  it('enemyHp and enemyAttack add up and tell the player', () => {
    const ctx = makeTestContext([mira])
    runSteps([{ enemyHp: 20 }, { enemyHp: -30 }, { enemyAttack: 15 }, { enemyAttack: -5 }], ctx)
    expect(ctx.run.nextFight).toMatchObject({ enemyHp: -10, enemyAttack: 10 })
    expect(ctx.lines).toEqual([
      'The enemies ahead are on guard (+20% HP).',
      'The enemies ahead are worn down (-30% HP).',
      'The enemies ahead are fired up (+15% attack).',
      'The enemies ahead are shaken (-5% attack).',
    ])
  })

  it('leave the boss’s own percent alone', () => {
    const ctx = makeTestContext([mira])
    runSteps([{ enemyHp: 20 }], ctx)
    expect(ctx.run.nextFight.bossPercent).toBe(0)
  })
})

describe('boss', () => {
  it('changes the boss’s HP and names the villain', () => {
    const ctx = makeTestContext([mira])
    runSteps([{ boss: 10 }, { boss: -15 }], ctx)
    expect(ctx.run.nextFight.bossPercent).toBe(-5)
    expect(ctx.lines).toEqual(['The Bone Abbot grows stronger (+10% HP).', 'The Bone Abbot is weakened (-15% HP).'])
  })
})

describe('fight', () => {
  it('writes down how the fight starts and says what that means', () => {
    const ctx = makeTestContext([mira])
    runSteps([{ fight: 'ambush' }, { fight: 'headstart' }, { fight: 'shield' }, { fight: 'slow' }], ctx)
    expect(ctx.run.nextFight.start).toEqual(['ambush', 'headstart', 'shield', 'slow'])
    expect(ctx.lines).toEqual([
      'The enemies will get the first move in the next battle.',
      'You will get the first move in the next battle.',
      'The party starts the next battle shielded (half damage on the first enemy turn).',
      'The enemies start the next battle slowed (1 less move on their first turn).',
    ])
  })
})

describe('ready', () => {
  it('is written down quietly, because skills and ults aren’t in battles yet', () => {
    const ctx = makeTestContext([mira])
    runSteps([{ ready: 'ult', to: 'party' }], ctx)
    expect(ctx.run.nextFight.ready).toEqual([{ move: 'ult', adventurer: 'a1' }])
    expect(ctx.lines).toEqual([])
  })
})

describe('spawnLine and removeLine', () => {
  it('say one or many, and name the kind of enemy that comes', () => {
    expect(spawnLine('bone_hound', 1)).toBe(`One more enemy in the next battle (${ENEMIES.bone_hound.name}).`)
    expect(spawnLine('bone_hound', 3)).toBe(`3 more enemies in the next battle (${ENEMIES.bone_hound.name} ×3).`)
    expect(removeLine(1)).toBe('One fewer enemy in the next battle.')
    expect(removeLine(2)).toBe('2 fewer enemies in the next battle.')
  })

  it('fall back to the kind’s id for an enemy the game doesn’t know', () => {
    expect(spawnLine('dragon', 1)).toBe('One more enemy in the next battle (dragon).')
  })
})
