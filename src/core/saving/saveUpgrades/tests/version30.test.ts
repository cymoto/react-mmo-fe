/**
 * Upgrading saves to version 30 (see ../version30.ts).
 * Each test reads an old save through readSave, so it runs every later upgrade too (and troop kinds
 * added since, like the pirate, are filled in as 0: the counts come out as today's noTroops()).
 */
import { describe, expect, it } from 'vitest'
import { readSave } from '../../saveFormat'
import { createNewGame, SAVE_VERSION } from '../../../gameState'
import { noTroops } from '../../../../config/troops'
import { DEFAULT_ESCORT } from '../../../../config/garrison'

describe('upgrading a save to version 30 (garrison troops)', () => {
  it('upgrades a version 29 save: one garrison per village (extras refunded), troops on nobody, and no fights or upkeep yet', () => {
    const fresh = createNewGame(1000)
    // What villages, convoys and the game looked like before troops: none of the new fields.
    const oldVillage = (garrison: number) => {
      const { garrisonLevel: _l, troops: _t, escort: _e, ...village } = fresh.map.villages[0]
      return { ...village, buildings: { ...village.buildings, garrison } }
    }
    const oldConvoy = { id: 'c1', village: 'v1', load: { copper: 5, gunpowder: 0, arrows: 0, reverence: 0, crystals: 0 }, leftAt: 0, arrivesAt: 10 }
    const { fights: _f, nextFightNumber: _n, fightResult: _r, upkeepOwed: _u, ...oldGame } = fresh
    const oldSave = {
      ...oldGame,
      version: 29,
      copper: 100,
      map: { ...fresh.map, villages: [oldVillage(3), oldVillage(1), oldVillage(0)], convoys: [oldConvoy] },
    }
    const upgraded = readSave(JSON.stringify(oldSave))!
    expect(upgraded.version).toBe(SAVE_VERSION)
    // The 2nd and 3rd garrisons cost 40,000 and 80,000, so 120,000 comes back.
    expect(upgraded.copper).toBe(120_100)
    expect(upgraded.map.villages.map((village) => village.buildings.garrison)).toEqual([1, 1, 0])
    expect(upgraded.map.villages.map((village) => village.garrisonLevel)).toEqual([1, 1, 0])
    for (const village of upgraded.map.villages) {
      expect(village.troops).toEqual(noTroops())
      // Version 30 gave no escort; version 33 then gave every village with none the default (1 of each troop).
      expect(village.escort).toEqual(DEFAULT_ESCORT)
    }
    expect(upgraded.map.convoys[0]).toEqual({ ...oldConvoy, troops: noTroops(), roadCheckAt: null, frozenAt: null })
    expect(upgraded.fights).toEqual([])
    expect(upgraded.nextFightNumber).toBe(1)
    expect(upgraded.fightResult).toBeNull()
    expect(upgraded.upkeepOwed).toBe(0)
  })

  it('refunds nothing when a village has one garrison or none', () => {
    const fresh = createNewGame(1000)
    const { fights: _f, nextFightNumber: _n, fightResult: _r, upkeepOwed: _u, ...oldGame } = fresh
    const villages = fresh.map.villages.map((village, index) => ({ ...village, buildings: { ...village.buildings, garrison: index % 2 } }))
    const upgraded = readSave(JSON.stringify({ ...oldGame, version: 29, copper: 100, map: { ...fresh.map, villages } }))!
    expect(upgraded.copper).toBe(100)
    expect(upgraded.map.villages.map((village) => village.garrisonLevel)).toEqual(villages.map((village) => village.buildings.garrison))
  })

  it('pays back a fourth garrison too: 40,000 + 80,000 + 160,000', () => {
    const fresh = createNewGame(1000)
    const { fights: _f, nextFightNumber: _n, fightResult: _r, upkeepOwed: _u, ...oldGame } = fresh
    const [first, ...others] = fresh.map.villages
    const villages = [{ ...first, buildings: { ...first.buildings, garrison: 4 } }, ...others]
    const upgraded = readSave(JSON.stringify({ ...oldGame, version: 29, copper: 0, map: { ...fresh.map, villages } }))!
    expect(upgraded.copper).toBe(280_000)
    expect(upgraded.map.villages[0].buildings.garrison).toBe(1)
  })
})
