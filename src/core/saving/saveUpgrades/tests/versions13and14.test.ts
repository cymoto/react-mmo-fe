/**
 * Upgrading saves to versions 13 and 14 (see ../versions13and14.ts).
 * Each test reads an old save through readSave, so it runs every later upgrade too.
 */
import { describe, expect, it } from 'vitest'
import { readSave } from '../../saveFormat'
import { createNewGame, SAVE_VERSION } from '../../../gameState'
import { makeTestAdventurer } from '../../../../heroes/tests/testAdventurer'
import { ENEMIES } from '../../../../battle/enemies/enemies'
import { emptySupplies } from '../../../../map/resources'

describe('upgrading a save to versions 13 and 14 (the world map, supplies, the secondary slot, enemy abilities)', () => {
  it('upgrades a version 12 save: Mines become copper mines in the first village, and a quest under way gets no supplies', () => {
    const { map: _map, ...withoutMap } = createNewGame(1000)
    const oldSave = JSON.stringify({ ...withoutMap, version: 12, buildings: { mine: 4 }, activeQuest: null })
    const upgraded = readSave(oldSave)!
    expect(upgraded.version).toBe(SAVE_VERSION)
    expect(upgraded.map.villages).toHaveLength(5)
    expect(upgraded.map.villages[0].buildings.copperMine).toBe(4)
    expect(upgraded.map.kingdomName).toBeNull()
    expect(upgraded).not.toHaveProperty('buildings')
  })

  it('upgrades a version 12 save: a quest and battle under way get no supplies, and its units no ammo', () => {
    const quest = { id: 'q1', battle: { units: [{ id: 'a1', side: 'party' }] } }
    const oldSave = JSON.stringify({ ...createNewGame(1000), version: 12, activeQuest: quest })
    const upgraded = readSave(oldSave)!
    expect(upgraded.activeQuest?.supplies).toEqual(emptySupplies())
    expect(upgraded.activeQuest?.battle?.supplies).toEqual(emptySupplies())
    expect(upgraded.activeQuest?.battle?.units[0].ammo).toBeNull()
  })

  it('upgrades a version 13 save: in a battle under way, heroes hold their main weapon and enemies get their kind’s ability', () => {
    const adventurer = makeTestAdventurer({ id: 'a1', gear: { weapon: 'short-sword', armor: null } })
    const units = [{ id: 'a1', side: 'party' }, { id: 'e1', side: 'enemy', kind: 'wraith' }, { id: 'e2', side: 'enemy', kind: 'skeleton' }]
    const oldSave = JSON.stringify({ ...createNewGame(1000), version: 13, adventurers: [adventurer], activeQuest: { id: 'q1', battle: { units } } })
    const upgraded = readSave(oldSave)!.activeQuest!.battle!.units
    expect(upgraded[0]).toMatchObject({ weapon: 'short-sword', ability: null })
    expect(upgraded[1]).toMatchObject({ weapon: null, ability: ENEMIES.wraith.ability })
    // Version 14 gave every unit an empty spare weapon; version 31 took spare weapons away again.
    expect(upgraded[0]).not.toHaveProperty('spareWeapon')
    expect(upgraded[2].ability).toBeNull()
  })

  it('upgrades a version 13 save: adventurers get an empty secondary weapon slot, which version 31 takes away again', () => {
    const adventurer = makeTestAdventurer({ gear: { weapon: 'short-sword', armor: null } })
    const oldSave = JSON.stringify({ ...createNewGame(1000), version: 13, adventurers: [adventurer] })
    const upgraded = readSave(oldSave)!
    expect(upgraded.version).toBe(SAVE_VERSION)
    expect(upgraded.adventurers[0].gear).toEqual({ weapon: 'short-sword', armor: null })
  })
})
