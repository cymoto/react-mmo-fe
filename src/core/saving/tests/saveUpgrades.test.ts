/**
 * The upgrade loop itself (saveUpgrades.ts): it runs the steps one version at a
 * time and leaves alone anything it has no step for. Version 34 started everyone
 * fresh, so older saves stay old and read as no save. 34 to 35 adds the port, 35 to 36 ship captains,
 * 36 to 37 turns money into a BigInt, 37 to 38 adds amulets, 38 to 39 adds items.
 */
import { describe, expect, it } from 'vitest'
import { upgradeOldSave } from '../saveUpgrades'
import { readSave, writeSave } from '../saveFormat'
import { createNewGame, PORT_SEED_MIX, SAVE_VERSION } from '../../gameState'
import { newPort } from '../../../port/port'
import { makeTestAdventurer } from '../../../heroes/tests/testAdventurer'
/** A saved hero as saves before version 39 wrote them: with no items. */
function withoutItems<Hero extends { items?: unknown }>(hero: Hero) {
  const { items: _none, ...rest } = hero
  return rest
}

/** A game written the way saves before version 37 were: money as a plain number of copper. */
function asOldSave<Game extends { copper: bigint }>(game: Game, version: number) {
  return { ...game, copper: Number(game.copper), version }
}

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
    const { port: _port, ...withoutPort } = asOldSave({ ...game, map: { ...game.map, clock: 5000 } }, 34)
    const old = withoutPort
    const upgraded = readSave(JSON.stringify(old))
    expect(upgraded?.version).toBe(SAVE_VERSION)
    expect(upgraded?.port).toEqual(newPort(5000, game.seed ^ PORT_SEED_MIX))
  })

  it('keeps a version 34 save’s port if it somehow has one', () => {
    const game = createNewGame(1000, 9)
    const old = asOldSave({ ...game, port: { ...game.port, wallCannons: 3 } }, 34)
    expect(readSave(JSON.stringify(old))?.port.wallCannons).toBe(3)
  })

  it('gives every ship of a version 35 save’s port no captain (in port, on a trip, or in a naval fight)', () => {
    const game = createNewGame(1000, 9)
    const ship = { id: 's1', kind: 'escort', crew: 2, riflemen: 1, name: 'Escort 1' }
    const trip = { id: 't1', cargo: {}, ships: [ship], leftAt: 0, arrivesAt: 1, nextFightAt: 1, frozenAt: null }
    const fight = { id: 'n1', kind: 'portRaid', trip: null, pirates: [], seed: 1, startedAt: 0, battle: null, ships: [ship], wallCannons: 0 }
    const old = asOldSave({ ...game, port: { ...game.port, ships: [ship, { ...ship, id: 's2', captain: 'a2' }], trips: [trip], fights: [fight] } }, 35)
    const upgraded = readSave(JSON.stringify(old))
    expect(upgraded?.version).toBe(SAVE_VERSION)
    expect(upgraded?.port.ships.map((one) => one.captain)).toEqual([null, 'a2'])
    expect(upgraded?.port.trips[0].ships[0].captain).toBeNull()
    expect(upgraded?.port.fights[0].ships[0].captain).toBeNull()
  })

  it('turns a version 36 save’s money into a BigInt, dropping any part of a copper', () => {
    const game = createNewGame(1000, 9)
    const away = { copper: 90.5, seconds: 90, supplies: { gunpowder: 0, arrows: 0, reverence: 0, crystals: 0 }, convoys: 0, robbed: 0, raidsBeaten: 0, raidsLost: 0 }
    const old = { ...asOldSave(game, 36), copper: 12_345.75, awayEarnings: away }
    const upgraded = readSave(JSON.stringify(old))
    expect(upgraded?.version).toBe(SAVE_VERSION)
    expect(upgraded?.copper).toBe(12_345n)
    expect(upgraded?.awayEarnings?.copper).toBe(90n)
  })

  it('upgrades a version 36 save with no away report too', () => {
    const upgraded = readSave(JSON.stringify(asOldSave(createNewGame(1000, 9), 36)))
    expect(upgraded?.copper).toBe(createNewGame(1000, 9).copper)
    expect(upgraded?.awayEarnings).toBeNull()
  })

  it('gives every hero and recruit of a version 37 save an empty amulet slot, and an empty amulet stash', () => {
    const game = { ...createNewGame(1000, 9), adventurers: [makeTestAdventurer()], recruits: [makeTestAdventurer({ id: 'a2' })] }
    const { amuletStash: _none, ...withoutAmulets } = game
    const upgraded = readSave(writeSave({ ...withoutAmulets, version: 37 } as never))
    expect(upgraded?.version).toBe(SAVE_VERSION)
    expect(upgraded?.amuletStash).toEqual([])
    expect(upgraded?.adventurers[0].gear).toEqual({ weapon: null, armor: null, amulet: null })
    expect(upgraded?.recruits[0].gear.amulet).toBeNull()
  })

  it('keeps an amulet a version 37 save’s hero somehow wears already', () => {
    const amulet = { tier: 'gold', points: { strength: 4 } } as const
    const game = { ...createNewGame(1000, 9), adventurers: [makeTestAdventurer({ gear: { weapon: null, armor: null, amulet } })] }
    const upgraded = readSave(writeSave({ ...game, version: 37 }))
    expect(upgraded?.adventurers[0].gear.amulet).toEqual(amulet)
  })

  it('gives every hero and recruit of a version 38 save an empty inventory, and an empty item stash', () => {
    const game = { ...createNewGame(1000, 9), adventurers: [makeTestAdventurer()], recruits: [makeTestAdventurer({ id: 'a2' })] }
    const { itemStash: _none, ...withoutStash } = game
    const old = { ...withoutStash, adventurers: game.adventurers.map(withoutItems), recruits: game.recruits.map(withoutItems), version: 38 }
    const upgraded = readSave(writeSave(old as never))
    expect(upgraded?.version).toBe(SAVE_VERSION)
    expect(upgraded?.itemStash).toEqual({})
    expect(upgraded?.adventurers[0].items).toEqual({})
    expect(upgraded?.recruits[0].items).toEqual({})
  })

  it('keeps items a version 38 save’s hero somehow carries already', () => {
    const game = { ...createNewGame(1000, 9), adventurers: [makeTestAdventurer({ items: { potion: 2 } })], itemStash: { potion: 1 } }
    const upgraded = readSave(writeSave({ ...game, version: 38 } as never))
    expect(upgraded?.adventurers[0].items).toEqual({ potion: 2 })
    expect(upgraded?.itemStash).toEqual({ potion: 1 })
  })

  it('turns the potions of units in a version 38 save’s boarding battle into items', () => {
    const game = createNewGame(1000, 9)
    const deck = { units: [{ id: 'troop-rifleman-1', potions: 2 }, { id: 'sailor-1' }, { id: 'pirate-rifleman-1', potions: 0 }] }
    const fight = { id: 'n1', ships: [], battle: { boarding: { battle: deck } } }
    const old = { ...game, port: { ...game.port, fights: [fight] }, version: 38 }
    const upgraded = readSave(writeSave(old as never))
    const units = (upgraded?.port.fights[0].battle as unknown as { boarding: typeof fight.battle.boarding }).boarding.battle.units
    expect(units).toEqual([{ id: 'troop-rifleman-1', items: { potion: 2 } }, { id: 'sailor-1' }, { id: 'pirate-rifleman-1', items: {} }])
  })

  it('keeps money far bigger than a plain number can hold exact through a save', () => {
    const game = { ...createNewGame(1000, 9), copper: 10n ** 36n + 1n }
    expect(readSave(writeSave(game))?.copper).toBe(10n ** 36n + 1n)
  })

  it('reads back a save of this version with its port', () => {
    const game = createNewGame(1000, 9)
    expect(readSave(writeSave(game))).toEqual(game)
  })
})
