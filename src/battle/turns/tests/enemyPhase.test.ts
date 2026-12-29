import { describe, expect, it } from 'vitest'
import { SeededDice } from '../../../core/random'
import { findUnit } from '../../battleState'
import { enemyTurnOrder, runEnemyPhase } from '../enemyPhase'
import { makeTestBattle } from '../../tests/testBattle'
import { makeTestUnit } from '../../tests/testUnit'
import { startingBrain } from '../../ai/brain'

const mira = makeTestUnit({ id: 'a1', name: 'Mira', tile: { x: 0, y: 0 }, hp: 20, defense: 1 })
const bram = makeTestUnit({ id: 'a2', name: 'Bram', tile: { x: 0, y: 5 }, hp: 20, defense: 1 })
// 10 Wisdom (resistance): hits aren't rolled up or down, so the damage below is exact.
const skeleton = makeTestUnit({ id: 'e1', side: 'enemy', name: 'Skeleton', tile: { x: 1, y: 0 }, attack: 3, resistance: 10 })
const dice = () => new SeededDice(9)

describe('runEnemyPhase', () => {
  it('an enemy next to an adventurer hits them without moving', () => {
    const after = runEnemyPhase(makeTestBattle([mira, bram, skeleton]), dice())
    expect(findUnit(after, 'e1')!.tile).toEqual({ x: 1, y: 0 })
    // 3 + 3 attack - 1 defense = 5.
    expect(findUnit(after, 'a1')!.hp).toBe(15)
    expect(after.log).toContain('Skeleton hits Mira for 5.')
    expect(after.enemyPhasesDone).toBe(1)
  })

  it('walks toward the nearest adventurer and hits them once next to them', () => {
    const far = { ...skeleton, tile: { x: 4, y: 0 } }
    const after = runEnemyPhase(makeTestBattle([mira, bram, far]), dice())
    expect(findUnit(after, 'e1')!.tile).toEqual({ x: 1, y: 0 })
    expect(findUnit(after, 'a1')!.hp).toBe(15)
  })

  it('only walks closer when it can’t reach anyone this turn', () => {
    const veryFar = { ...skeleton, tile: { x: 7, y: 0 } }
    const after = runEnemyPhase(makeTestBattle([mira, bram, veryFar]), dice())
    expect(findUnit(after, 'e1')!.tile).toEqual({ x: 4, y: 0 })
    expect(findUnit(after, 'a1')!.hp).toBe(20)
  })

  it('an enemy with range hits from where it stands', () => {
    const archer = { ...skeleton, tile: { x: 3, y: 0 }, attackRange: 3 }
    const after = runEnemyPhase(makeTestBattle([mira, bram, archer]), dice())
    expect(findUnit(after, 'e1')!.tile).toEqual({ x: 3, y: 0 })
    expect(findUnit(after, 'a1')!.hp).toBe(15)
  })

  it('never walks through an adventurer', () => {
    // Mira stands in a corridor; the skeleton can't pass her to reach Bram behind.
    const map = { cols: 8, rows: 6, walls: [{ x: 1, y: 1 }, { x: 2, y: 1 }, { x: 3, y: 1 }], lakes: [], forests: [] }
    const blocker = { ...mira, tile: { x: 1, y: 0 } }
    const behind = { ...bram, tile: { x: 0, y: 0 }, hp: 1 }
    const enemy = { ...skeleton, tile: { x: 3, y: 0 } }
    const after = runEnemyPhase(makeTestBattle([blocker, behind, enemy], { map }), dice())
    expect(findUnit(after, 'a2')!.hp).toBe(1)
  })

  it('loses the battle when every adventurer falls', () => {
    const weak = { ...mira, hp: 2 }
    const after = runEnemyPhase(makeTestBattle([weak, { ...bram, hp: 0 }, skeleton]), dice())
    expect(after.result).toBe('lost')
    expect(after.log).toContain('Mira falls.')
  })

  it('a head start means the enemies skip their first turn', () => {
    const battle = makeTestBattle([mira, bram, skeleton], { start: ['headstart'] })
    const after = runEnemyPhase(battle, dice())
    expect(findUnit(after, 'a1')!.hp).toBe(20)
    expect(after.enemyPhasesDone).toBe(1)
    expect(findUnit(runEnemyPhase(after, dice()), 'a1')!.hp).toBe(15)
  })

  it('a shield halves the damage in the first enemy turn', () => {
    const battle = makeTestBattle([mira, bram, skeleton], { start: ['shield'] })
    expect(findUnit(runEnemyPhase(battle, dice()), 'a1')!.hp).toBe(17)
  })

  it('slow enemies walk 1 tile less in their first turn', () => {
    const far = { ...skeleton, tile: { x: 4, y: 0 } }
    const battle = makeTestBattle([mira, bram, far], { start: ['slow'] })
    expect(findUnit(runEnemyPhase(battle, dice()), 'e1')!.tile).toEqual({ x: 2, y: 0 })
  })

  describe('with AI tags', () => {
    it('an assassin skips the nearest adventurer and goes after the one with the least HP', () => {
      const hurtBram = { ...bram, tile: { x: 4, y: 5 }, hp: 3 }
      const hound = { ...skeleton, tile: { x: 4, y: 0 }, moveRange: 5, ai: startingBrain(['assassin']) }
      const after = runEnemyPhase(makeTestBattle([mira, hurtBram, hound]), dice())
      expect(findUnit(after, 'a1')!.hp).toBe(20)
      expect(findUnit(after, 'a2')!.hp).toBe(0)
    })

    it('saves the mode each enemy chose on the enemy, so the next turn remembers it', () => {
      const worm = { ...skeleton, tile: { x: 2, y: 0 }, ai: startingBrain(['sentry']) }
      const after = runEnemyPhase(makeTestBattle([mira, bram, worm]), dice())
      expect(findUnit(after, 'e1')!.ai?.mode).toBe('attacking')
      expect(after.log).toContain('Skeleton notices you!')
    })

    it('says so in the log when an enemy starts to flee', () => {
      const coward = { ...skeleton, tile: { x: 4, y: 0 }, hp: 2, maxHp: 12, ai: startingBrain(['coward']) }
      const after = runEnemyPhase(makeTestBattle([mira, bram, coward]), dice())
      expect(after.log).toContain('Skeleton tries to get away!')
      expect(findUnit(after, 'a1')!.hp).toBe(20)
    })
  })
})

describe('runEnemyPhase with enemy classes', () => {
  it('an enemy priest heals a badly hurt ally and pays Divinity for it', () => {
    const hurt = { ...skeleton, id: 'e1', hp: 3, maxHp: 20, tile: { x: 6, y: 2 }, ai: startingBrain(['sentry']) }
    const priest = makeTestUnit({ id: 'e2', side: 'enemy', name: 'Priest', tile: { x: 7, y: 2 }, spells: ['heal'], divinity: 9, maxDivinity: 9, miraclePower: 2, ai: startingBrain(['vulnerable']) })
    const after = runEnemyPhase(makeTestBattle([mira, bram, hurt, priest]), dice())
    expect(findUnit(after, 'e1')!.hp).toBe(3 + 2 + 2 * 2)
    expect(findUnit(after, 'e2')!.divinity).toBe(6)
    expect(after.log).toContain('Priest casts Heal on Skeleton and heals 6.')
  })
})

describe('runEnemyPhase edge cases', () => {
  it('does nothing once the battle is over', () => {
    const battle = makeTestBattle([mira, skeleton], { result: 'won' })
    expect(runEnemyPhase(battle, dice())).toBe(battle)
  })

  it('lists the standing enemies in the order they act, leaving out the fallen and the party', () => {
    const fallen = { ...skeleton, id: 'e2', hp: 0, tile: { x: 7, y: 5 } }
    const boss = { ...skeleton, id: 'boss', tile: { x: 7, y: 0 } }
    expect(enemyTurnOrder(makeTestBattle([mira, skeleton, fallen, boss]))).toEqual(['e1', 'boss'])
  })

  it('stops the turn once the last adventurer falls: the enemies after that do nothing', () => {
    const weak = { ...mira, hp: 1 }
    const second = { ...skeleton, id: 'e2', name: 'Skeleton 2', tile: { x: 0, y: 1 } }
    const after = runEnemyPhase(makeTestBattle([weak, skeleton, second]), dice())
    expect(after.result).toBe('lost')
    expect(after.log.filter((line) => line.includes('Skeleton 2'))).toEqual([])
  })

  it('counts every enemy turn, even one lost to a head start', () => {
    const battle = makeTestBattle([mira, skeleton], { start: ['headstart'] })
    expect(runEnemyPhase(battle, dice()).enemyPhasesDone).toBe(1)
  })
})

describe('how far an enemy walks', () => {
  it('an enemy that cannot walk (move 0) stays where it is', () => {
    const rooted = { ...skeleton, moveRange: 0, tile: { x: 7, y: 5 } }
    const after = runEnemyPhase(makeTestBattle([mira, bram, rooted]), dice())
    expect(findUnit(after, 'e1')!.tile).toEqual({ x: 7, y: 5 })
  })

  it('a slow start never takes the last tile of walk away from an enemy that can walk', () => {
    const plodder = { ...skeleton, moveRange: 1, tile: { x: 7, y: 5 } }
    const after = runEnemyPhase(makeTestBattle([mira, bram, plodder], { start: ['slow'] }), dice())
    expect(findUnit(after, 'e1')!.tile).not.toEqual({ x: 7, y: 5 })
  })
})

describe('runEnemyPhase with potions (boarding battles)', () => {
  it('a pirate rifleman uses a potion on the badly hurt ally next to it, then still takes its shot (an item doesn’t end its go)', () => {
    const rifleman = makeTestUnit({ id: 'e1', side: 'enemy', name: 'Pirate rifleman', tile: { x: 5, y: 2 }, attackRange: 5, items: { potion: 2 }, ai: startingBrain([]) })
    const mate = makeTestUnit({ id: 'e2', side: 'enemy', name: 'Deckhand', tile: { x: 5, y: 3 }, hp: 4, maxHp: 20, ai: startingBrain([]) })
    const after = runEnemyPhase(makeTestBattle([mira, rifleman, mate]), dice())
    expect(findUnit(after, 'e1')!.items).toEqual({ potion: 1 })
    expect(findUnit(after, 'e2')!.hp).toBeGreaterThan(4)
    expect(after.log.some((line) => line.startsWith('Pirate rifleman uses a potion on Deckhand'))).toBe(true)
    expect(after.log.at(-1)).not.toMatch(/uses a potion/)
  })
})
