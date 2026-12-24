/**
 * Upgrading saves to version 8 (see ../version8.ts).
 * Each test reads an old save through readSave, so it runs every later upgrade too.
 */
import { describe, expect, it } from 'vitest'
import { readSave } from '../../saveFormat'
import { makeTestAdventurer } from '../../../../heroes/tests/testAdventurer'
import { makeTestBattle } from '../../../../battle/tests/testBattle'
import { makeTestUnit } from '../../../../battle/tests/testUnit'
import { gameOnQuest } from '../../../tests/gameOnQuest'

describe('upgrading a save to version 8 (learned spells, armor weights, parrying)', () => {
  it('upgrades a version 7 save (from before learned spells and parrying)', () => {
    const stats = { ...makeTestAdventurer().stats, intelligence: 4, faith: 3, strength: 1, toughness: 1 }
    const { spells: _s, ...oldMage } = makeTestAdventurer({ stats, deity: 'sun', gear: { weapon: null, armor: 'leather-armor' } })
    const { spells: _r, ...oldRecruit } = makeTestAdventurer({ id: 'a2' })
    const { canParry: _p, cantMoveAndShoot: _c, ...oldPriest } = makeTestUnit({ id: 'a1', spells: ['sunlight', 'moonbeam'] as never })
    const { parry: _q, ...oldBattle } = makeTestBattle([oldPriest as never])
    const onQuest = gameOnQuest()
    const older = {
      ...onQuest,
      version: 7,
      adventurers: [oldMage],
      recruits: [oldRecruit],
      activeQuest: { ...onQuest.activeQuest!, battle: oldBattle },
    }
    const upgraded = readSave(JSON.stringify(older))!
    // They keep what they could cast before: Firebolt from Intelligence, a miracle from their deity (now Heal).
    expect(upgraded.adventurers[0].spells).toEqual(['firebolt', 'heal'])
    expect(upgraded.recruits[0].spells).toEqual([])
    // Leather armor now needs Strength and Toughness 2, so it goes back to the stash.
    expect(upgraded.adventurers[0].gear.armor).toBeNull()
    expect(upgraded.stash).toEqual(['leather-armor'])
    const battle = upgraded.activeQuest!.battle!
    expect(battle.parry).toBeNull()
    expect(battle.units[0]).toMatchObject({ spells: ['heal'], canParry: false, cantMoveAndShoot: false })
  })
})
