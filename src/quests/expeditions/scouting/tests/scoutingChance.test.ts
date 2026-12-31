/**
 * A scouting party's chance (n): 0.6 x the party's power over the power needed, plus up to 10%
 * for each usable kind of supply sent, never below 5% or above 95%.
 */
import { describe, expect, it } from 'vitest'
import { makeTestAdventurer } from '../../../../heroes/tests/testAdventurer'
import { scoutingChance } from '../scoutingChance'
import { archer, caster, scoutingGame, swordsman } from './testScouting'

describe('scouting chance', () => {
  const game = scoutingGame()

  it('is 0.6 x the power over the power needed with no supplies', () => {
    // Mira (9) and Bram (8) on the arrows card (48 needed).
    expect(scoutingChance(game, { resource: 'arrows', party: [archer.id, swordsman.id] }, {})).toBeCloseTo((0.6 * 17) / 48)
  })

  it('adds the supply bonus for each usable kind sent', () => {
    // Mira alone on 3 stops: enough is 15 arrows, 6 food and 3 medicine.
    const party = { resource: 'arrows' as const, party: [archer.id] }
    const plain = (0.6 * 9) / 48
    expect(scoutingChance(game, party, { arrows: 15 })).toBeCloseTo(plain + 0.1)
    expect(scoutingChance(game, party, { arrows: 15, food: 6, medicine: 3 })).toBeCloseTo(plain + 0.3)
    // Crystals do nothing for her: she knows no spell.
    expect(scoutingChance(game, party, { crystals: 50 })).toBeCloseTo(plain)
  })

  it('is never below 5%', () => {
    expect(scoutingChance(game, { resource: 'arrows', party: [caster.id] }, {})).toBe(0.05)
  })

  it('is never above 95%', () => {
    const giant = makeTestAdventurer({ id: 'a8', level: 100 })
    expect(scoutingChance(scoutingGame([giant]), { resource: 'arrows', party: [giant.id] }, {})).toBe(0.95)
  })

  it('is 0 for a resource with no card on the board', () => {
    const empty = { ...game, expeditionBoard: { offers: [], rolled: 7 } }
    expect(scoutingChance(empty, { resource: 'arrows', party: [archer.id] }, {})).toBe(0)
  })
})
