/**
 * Upgrading saves to versions 15 to 22 (see ../versions15to22.ts).
 * Each test reads an old save through readSave, so it runs every later upgrade too.
 */
import { describe, expect, it } from 'vitest'
import { readSave } from '../../saveFormat'
import { createNewGame, SAVE_VERSION } from '../../../gameState'
import { makeTestAdventurer } from '../../../../heroes/tests/testAdventurer'

describe('upgrading a save to versions 15 to 22 (Barrier, stables, fight scenes, secondary weapons, the tally, Haste, Ice Wall, forests)', () => {
  it('upgrades a version 14 save: units in a battle under way have no Barrier', () => {
    const quest = { battle: { units: [{ id: 'a1', side: 'party' }] } }
    const oldSave = JSON.stringify({ ...createNewGame(1000), version: 14, activeQuest: quest })
    const upgraded = readSave(oldSave)!
    expect(upgraded.version).toBe(SAVE_VERSION)
    expect(upgraded.activeQuest?.battle?.units[0].barrierTurns).toBe(0)
  })

  it('upgrades a version 15 save: every village gets 0 stables', () => {
    const game = createNewGame(1000)
    const villages = game.map.villages.map(({ buildings: { stable: _stable, ...rest }, ...village }) => ({ ...village, buildings: rest }))
    const oldSave = JSON.stringify({ ...game, version: 15, map: { ...game.map, villages } })
    const upgraded = readSave(oldSave)!
    expect(upgraded.version).toBe(SAVE_VERSION)
    expect(upgraded.map.villages.map((village) => village.buildings.stable)).toEqual([0, 0, 0, 0, 0])
  })

  it('upgrades a version 16 save: a battle under way gets no fight scenes yet', () => {
    const quest = { battle: { units: [] } }
    const oldSave = JSON.stringify({ ...createNewGame(1000), version: 16, activeQuest: quest })
    const upgraded = readSave(oldSave)!
    expect(upgraded.version).toBe(SAVE_VERSION)
    expect(upgraded.activeQuest?.battle).toMatchObject({ scenes: [], nextSceneId: 1 })
  })

  it('upgrades a version 17 save: old-style fight scenes are dropped', () => {
    const quest = { battle: { units: [], scenes: [{ id: 1, attackerId: 'e1' }], nextSceneId: 2 } }
    const oldSave = JSON.stringify({ ...createNewGame(1000), version: 17, activeQuest: quest })
    const upgraded = readSave(oldSave)!
    expect(upgraded.activeQuest?.battle).toMatchObject({ scenes: [], nextSceneId: 2 })
  })

  it('upgrades a version 18 save: a main weapon carried as the secondary goes back to the stash', () => {
    const adventurer = { ...makeTestAdventurer(), gear: { weapon: 'short-sword', armor: null, secondary: 'hunting-bow' } }
    const oldSave = JSON.stringify({ ...createNewGame(1000), version: 18, adventurers: [adventurer], stash: ['dagger'] })
    const upgraded = readSave(oldSave)!
    expect(upgraded.version).toBe(SAVE_VERSION)
    // (Version 31 then takes the secondary slot away altogether.)
    expect(upgraded.adventurers[0].gear).toEqual({ weapon: 'short-sword', armor: null })
    expect(upgraded.stash).toEqual(['dagger', 'hunting-bow'])
  })

  it('upgrades a version 19 save: the map gets an empty tally and an old away notice is dropped', () => {
    const { tally: _tally, ...map } = createNewGame(1000).map
    const oldSave = JSON.stringify({ ...createNewGame(1000), version: 19, map, awayEarnings: { copper: 50, seconds: 50 } })
    const upgraded = readSave(oldSave)!
    expect(upgraded.version).toBe(SAVE_VERSION)
    expect(upgraded.map.tally).toEqual({ convoysArrived: 0, convoysRobbed: 0, raidsBeaten: 0, raidsLost: 0 })
    expect(upgraded.awayEarnings).toBeNull()
  })

  it('upgrades a version 20 save: a battle under way has nobody hasted and no ice', () => {
    const quest = { battle: { units: [{ id: 'a1' }], scenes: [], nextSceneId: 1 } }
    const oldSave = JSON.stringify({ ...createNewGame(1000), version: 20, activeQuest: quest })
    const upgraded = readSave(oldSave)!
    expect(upgraded.version).toBe(SAVE_VERSION)
    expect(upgraded.activeQuest?.battle).toMatchObject({ units: [{ id: 'a1', hasteTurns: 0 }], ice: [] })
  })

  it('upgrades a version 21 save: a battle under way has no forests', () => {
    const quest = { battle: { units: [], map: { cols: 8, rows: 6, walls: [], lakes: [] }, ice: [] } }
    const oldSave = JSON.stringify({ ...createNewGame(1000), version: 21, activeQuest: quest })
    const upgraded = readSave(oldSave)!
    expect(upgraded.version).toBe(SAVE_VERSION)
    expect(upgraded.activeQuest?.battle?.map.forests).toEqual([])
  })
})
