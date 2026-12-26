/**
 * The upgrade loop itself (saveUpgrades.ts): it runs the steps one version at a
 * time and leaves alone anything it has no step for. Version 34 started everyone
 * fresh, so older saves stay old and read as no save. 34 to 35 adds the port, 35 to 36 ship captains.
 */
import { describe, expect, it } from 'vitest'
import { upgradeOldSave } from '../saveUpgrades'
import { readSave, writeSave } from '../saveFormat'
import { createNewGame, PORT_SEED_MIX, SAVE_VERSION } from '../../gameState'
import { newPort } from '../../../port/port'

describe('upgrading old saves', () => {
  it('passes anything that is not a save through untouched', () => {
    expect(upgradeOldSave(null)).toBeNull()
    expect(upgradeOldSave('text')).toBe('text')
    expect(upgradeOldSave({ hello: 1 })).toEqual({ hello: 1 })
    expect(upgradeOldSave({ version: 'one' })).toEqual({ version: 'one' })
  })

  it('leaves a save of the current version as it is', () => {
    const game = createNewGame(1000)
    expect(upgradeOldSave(game)).toBe(game)
  })

  it('leaves a save from before the fresh start (version 33 or older) at its old version', () => {
    expect(upgradeOldSave({ version: 33, copper: 5 })).toEqual({ version: 33, copper: 5 })
    expect(upgradeOldSave({ version: 1, copper: 5 })).toEqual({ version: 1, copper: 5 })
  })

  it('gives a version 34 save an empty port, starting on the map’s clock with its own seed', () => {
    const game = createNewGame(1000, 9)
    const { port: _port, ...withoutPort } = { ...game, map: { ...game.map, clock: 5000 } }
    const old = { ...withoutPort, version: 34 }
    const upgraded = readSave(JSON.stringify(old))
    expect(upgraded?.version).toBe(SAVE_VERSION)
    expect(upgraded?.port).toEqual(newPort(5000, game.seed ^ PORT_SEED_MIX))
  })

  it('keeps a version 34 save’s port if it somehow has one', () => {
    const game = createNewGame(1000, 9)
    const old = { ...game, version: 34, port: { ...game.port, wallCannons: 3 } }
    expect(readSave(JSON.stringify(old))?.port.wallCannons).toBe(3)
  })

  it('gives every ship of a version 35 save’s port no captain (in port, on a trip, or in a naval fight)', () => {
    const game = createNewGame(1000, 9)
    const ship = { id: 's1', kind: 'escort', crew: 2, riflemen: 1, name: 'Escort 1' }
    const trip = { id: 't1', cargo: {}, ships: [ship], leftAt: 0, arrivesAt: 1, nextFightAt: 1, frozenAt: null }
    const fight = { id: 'n1', kind: 'portRaid', trip: null, pirates: [], seed: 1, startedAt: 0, battle: null, ships: [ship], wallCannons: 0 }
    const old = { ...game, version: 35, port: { ...game.port, ships: [ship, { ...ship, id: 's2', captain: 'a2' }], trips: [trip], fights: [fight] } }
    const upgraded = readSave(JSON.stringify(old))
    expect(upgraded?.version).toBe(SAVE_VERSION)
    expect(upgraded?.port.ships.map((one) => one.captain)).toEqual([null, 'a2'])
    expect(upgraded?.port.trips[0].ships[0].captain).toBeNull()
    expect(upgraded?.port.fights[0].ships[0].captain).toBeNull()
  })

  it('reads back a save of this version with its port', () => {
    const game = createNewGame(1000, 9)
    expect(readSave(writeSave(game))).toEqual(game)
  })
})
