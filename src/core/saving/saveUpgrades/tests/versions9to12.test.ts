/**
 * Upgrading saves to versions 9 to 12 (see ../versions9to12.ts).
 * Each test reads an old save through readSave, so it runs every later upgrade too.
 */
import { describe, expect, it } from 'vitest'
import { readSave } from '../../saveFormat'
import { createNewGame, SAVE_VERSION } from '../../../gameState'
import { makeTestAdventurer } from '../../../../heroes/tests/testAdventurer'
import { makeTestBattle } from '../../../../battle/tests/testBattle'
import { makeTestUnit } from '../../../../battle/tests/testUnit'
import { gameOnQuest } from '../../../tests/gameOnQuest'

describe('upgrading a save to versions 9 to 12 (no Charisma, the musket, lakes, the mortar)', () => {
  it('upgrades a version 8 save (from before Charisma was taken out)', () => {
    const startingStats = { ...makeTestAdventurer().stats, charisma: 2 }
    // Two bought points went into Charisma (2 -> 4), so they come back as points to spend.
    const stats = { ...startingStats, charisma: 4 }
    const hired = { ...makeTestAdventurer({ attributePoints: 1 }), stats, startingStats }
    const recruit = { ...makeTestAdventurer({ id: 'a2' }), stats: startingStats, startingStats }
    const older = { ...createNewGame(1000), version: 8, adventurers: [hired], recruits: [recruit] }
    const upgraded = readSave(JSON.stringify(older))!
    expect(upgraded.version).toBe(SAVE_VERSION)
    expect(upgraded.adventurers[0].stats).toEqual(makeTestAdventurer().stats)
    expect(upgraded.adventurers[0].startingStats).toEqual(makeTestAdventurer().stats)
    expect(upgraded.adventurers[0].attributePoints).toBe(3)
    expect(upgraded.recruits[0].stats).not.toHaveProperty('charisma')
    expect(upgraded.recruits[0].attributePoints).toBe(0)
  })

  it('upgrades a version 9 save (from before the rifle became a musket)', () => {
    const gunner = { ...makeTestAdventurer(), gear: { weapon: 'rifle', armor: null } }
    const older = {
      ...createNewGame(1000),
      version: 9,
      adventurers: [gunner],
      recruits: [makeTestAdventurer({ id: 'a2' })],
      stash: ['rifle', 'dagger'],
      questResult: { loot: 'rifle' },
    }
    const upgraded = readSave(JSON.stringify(older))!
    expect(upgraded.version).toBe(SAVE_VERSION)
    expect(upgraded.adventurers[0].gear.weapon).toBe('musket')
    expect(upgraded.stash).toEqual(['musket', 'dagger'])
    expect(upgraded.questResult).toMatchObject({ loot: 'musket' })
  })

  it('upgrades a version 10 save (from before lakes): a battle under way gets no lakes', () => {
    const onQuest = gameOnQuest()
    const { lakes: _l, ...oldMap } = makeTestBattle([]).map
    const older = { ...onQuest, version: 10, activeQuest: { ...onQuest.activeQuest!, battle: { ...makeTestBattle([]), map: oldMap } } }
    const upgraded = readSave(JSON.stringify(older))!
    expect(upgraded.version).toBe(SAVE_VERSION)
    expect(upgraded.activeQuest!.battle!.map.lakes).toEqual([])
  })

  it('upgrades a version 11 save (from before the mortar): battle units get normal reach and can dodge', () => {
    const onQuest = gameOnQuest()
    const { minAttackRange: _m, arcs: _a, noDodge: _n, ...oldUnit } = makeTestUnit()
    const older = { ...onQuest, version: 11, activeQuest: { ...onQuest.activeQuest!, battle: makeTestBattle([oldUnit as never]) } }
    const upgraded = readSave(JSON.stringify(older))!
    expect(upgraded.version).toBe(SAVE_VERSION)
    expect(upgraded.activeQuest!.battle!.units[0]).toMatchObject({ minAttackRange: 1, arcs: false, noDodge: false })
  })
})
