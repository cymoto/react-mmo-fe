import { describe, expect, it } from 'vitest'
import { makeTestAdventurer } from '../../../../heroes/tests/testAdventurer'
import { emptyNextFight } from '../../context'
import { nextFightSummary } from '../nextFightSummary'

const roster = [makeTestAdventurer({ id: 'a1', name: 'Mira' }), makeTestAdventurer({ id: 'a2', name: 'Bram' })]

describe('nextFightSummary', () => {
  it('is empty when nothing changes the next battle', () => {
    expect(nextFightSummary(emptyNextFight(), roster)).toEqual([])
  })

  it('lists every pending change in short lines', () => {
    const nextFight = {
      ...emptyNextFight(),
      start: ['ambush', 'shield'],
      enemies: { bone_hound: 2, skeleton: -1, skeleton_archer: 0 },
      bossPercent: -10,
      enemyHp: 20,
      enemyAttack: -5,
      buffs: { a1: { strength: 1, agility: -1 }, a2: {} },
    }
    expect(nextFightSummary(nextFight, roster)).toEqual([
      'Ambush: the enemies move first',
      'Shielded on the first enemy turn',
      '+2 Bone hound',
      '1 fewer enemy',
      'Enemies +20% HP',
      'Enemies -5% attack',
      'Boss -10% HP',
      'Mira +1 STR, -1 AGI',
    ])
  })

  it('shows an ambush and a head start as cancelling out', () => {
    const nextFight = { ...emptyNextFight(), start: ['headstart', 'ambush'] }
    expect(nextFightSummary(nextFight, roster)).toEqual(['Ambush and head start cancel out'])
  })

  it('adds up fewer enemies of every kind', () => {
    const nextFight = { ...emptyNextFight(), enemies: { skeleton: -1, ice_wizard: -2 } }
    expect(nextFightSummary(nextFight, roster)).toEqual(['3 fewer enemies'])
  })
})
