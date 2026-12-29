import { describe, expect, it } from 'vitest'
import { makeTestBattle } from '../../../tests/testBattle'
import { chooseTarget } from '../targeting'
import { makeEnemy, makePlayer, testMap } from '../../tests/testAi'

// Mira is close but healthy and can't cast. Bram is far, hurt, and a strong caster.
const mira = makePlayer('mira', 3, 0, { hp: 20, spellPower: 0 })
const bram = makePlayer('bram', 0, 5, { hp: 4, spellPower: 6 })
const fallen = makePlayer('fallen', 4, 0, { hp: 0 })

describe('chooseTarget', () => {
  it('a brute (or an enemy with no targeting tag) goes for the nearest adventurer', () => {
    const skeleton = makeEnemy('e1', 5, 0, ['brute'])
    expect(chooseTarget(makeTestBattle([mira, bram, fallen, skeleton]), skeleton)?.id).toBe('mira')
  })

  it('an assassin goes for the adventurer with the least HP, even if they are further away', () => {
    const hound = makeEnemy('e1', 5, 0, ['assassin'])
    expect(chooseTarget(makeTestBattle([mira, bram, hound]), hound)?.id).toBe('bram')
  })

  it('a mage hunter goes for the strongest caster', () => {
    const wraith = makeEnemy('e1', 5, 0, ['mage_hunter'])
    const healer = { ...mira, spellPower: 0, miraclePower: 9 }
    expect(chooseTarget(makeTestBattle([healer, bram, wraith]), wraith)?.id).toBe('mira')
    expect(chooseTarget(makeTestBattle([mira, bram, wraith]), wraith)?.id).toBe('bram')
  })

  it('when two targeting tags disagree, the first tag in the list wins', () => {
    const tough = { ...bram, hp: 30 }
    const hunter = makeEnemy('e1', 5, 0, ['mage_hunter', 'assassin'])
    const killer = makeEnemy('e1', 5, 0, ['assassin', 'mage_hunter'])
    expect(chooseTarget(makeTestBattle([mira, tough, hunter]), hunter)?.id).toBe('bram')
    expect(chooseTarget(makeTestBattle([mira, tough, killer]), killer)?.id).toBe('mira')
  })

  describe('when there is no path to a target', () => {
    // Walls shut in the top-left corner, so nobody can reach Bram there.
    const walls = [{ x: 1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }]
    const shutIn = makePlayer('bram', 0, 0, { hp: 1, spellPower: 9 })
    const open = makePlayer('mira', 0, 5, { hp: 20 })
    const battleWith = (...units: Parameters<typeof makeTestBattle>[0]) => makeTestBattle(units, { map: testMap(walls) })

    it('a brute picks someone it can reach, even if they are further away', () => {
      const skeleton = makeEnemy('e1', 3, 0, ['brute'])
      expect(chooseTarget(battleWith(shutIn, open, skeleton), skeleton)?.id).toBe('mira')
    })

    it('an assassin skips the weakest adventurer if it can’t reach them', () => {
      const hound = makeEnemy('e1', 3, 0, ['assassin'])
      expect(chooseTarget(battleWith(shutIn, open, hound), hound)?.id).toBe('mira')
    })

    it('an adventurer blocking a corridor counts: the assassin goes for the blocker instead', () => {
      const corridor = testMap([1, 2, 3, 4, 5, 6, 7].map((x) => ({ x, y: 1 })))
      const weakBehind = makePlayer('bram', 0, 0, { hp: 1 })
      const blocker = makePlayer('mira', 3, 0, { hp: 20 })
      const hound = makeEnemy('e1', 7, 0, ['assassin'])
      expect(chooseTarget(makeTestBattle([weakBehind, blocker, hound], { map: corridor }), hound)?.id).toBe('mira')
    })

    it('still picks someone when nobody can be reached', () => {
      const skeleton = makeEnemy('e1', 3, 0, ['brute'])
      expect(chooseTarget(battleWith(shutIn, skeleton), skeleton)?.id).toBe('bram')
    })
  })

  it('gives nobody when every adventurer has fallen', () => {
    const skeleton = makeEnemy('e1', 5, 0, ['brute'])
    expect(chooseTarget(makeTestBattle([fallen, skeleton]), skeleton)).toBeUndefined()
  })
})

describe('the crowd_hunter tag on an enemy without the flame breath', () => {
  it('goes for the hero standing in the biggest group, even past a nearer lone hero', () => {
    const lone = makePlayer('lone', 5, 0)
    const crowd = [makePlayer('a1', 1, 4), makePlayer('a2', 2, 4), makePlayer('a3', 1, 5)]
    const brute = makeEnemy('e1', 7, 0, ['crowd_hunter'])
    const battle = makeTestBattle([lone, ...crowd, brute])
    expect(crowd.map((hero) => hero.id)).toContain(chooseTarget(battle, brute)?.id)
    // A plain brute goes for the nearest instead.
    const plain = makeEnemy('e1', 7, 0, ['brute'])
    expect(chooseTarget(makeTestBattle([lone, ...crowd, plain]), plain)?.id).toBe('lone')
  })

  it('picks the nearest of the group on a tie in group size', () => {
    const crowd = [makePlayer('far', 0, 5), makePlayer('near', 1, 4)]
    const brute = makeEnemy('e1', 7, 0, ['crowd_hunter'])
    expect(chooseTarget(makeTestBattle([...crowd, brute]), brute)?.id).toBe('near')
  })
})
