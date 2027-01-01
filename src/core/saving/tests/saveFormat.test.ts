/**
 * Writing a game state as text and reading it back, and which saves it refuses.
 * Saves from before version 40 (the fresh start for village unlocks) have no upgrade:
 * they read as no save, so the game starts fresh.
 */
import { describe, expect, it } from 'vitest'
import { readSave, writeSave } from '../saveFormat'
import { stringifyWithBigInts } from '../bigintJson'
import { createNewGame, SAVE_VERSION, type GameState } from '../../gameState'
import { makeTestAdventurer } from '../../../heroes/tests/testAdventurer'
import { LOCAL_PLAYER } from '../../actions'
import { applyAction } from '../../applyAction'

/** A game (from moment 1000) with one adventurer, a1, out on the first quest on the board. */
const gameOnQuest = (): GameState => {
  const game = { ...createNewGame(1000), adventurers: [makeTestAdventurer()] }
  const ticked = applyAction(game, { type: 'tick', now: 1000, player: LOCAL_PLAYER })
  return applyAction(ticked, { type: 'startQuest', offer: 'q1', party: ['a1'], player: LOCAL_PLAYER })
}

describe('save format', () => {
  // Every kind of game reads back exactly as it was written.
  it.each([
    ['a plain game', () => ({ ...createNewGame(1000), copper: 123n })],
    ['a quest under way', () => gameOnQuest()],
    ['a roster', () => ({ ...createNewGame(1000), adventurers: [makeTestAdventurer()] })],
    ['your own character', () => ({ ...createNewGame(1000), adventurers: [makeTestAdventurer()], playerHeroId: 'a1' })],
  ])('reads back exactly what it wrote: %s', (_name, makeGame) => {
    const game = makeGame()
    expect(readSave(writeSave(game))).toEqual(game)
  })

  it('gives null for text that is not a save, or a save from an unknown version', () => {
    expect(readSave('not json')).toBeNull()
    expect(readSave('{"hello": 1}')).toBeNull()
    expect(readSave(stringifyWithBigInts({ ...createNewGame(1000), version: 999 }))).toBeNull()
  })

  // Version 40 (village unlocks) wiped every save (n: "Yes, wipe and build"): nothing older upgrades any more.
  it('reads an older save as no save at all, even one shaped like today’s, so the game starts fresh (n: every old save is cleared)', () => {
    expect(SAVE_VERSION).toBe(40)
    for (const version of [33, 34, 39]) expect(readSave(stringifyWithBigInts({ ...createNewGame(1000), version }))).toBeNull()
    expect(readSave(stringifyWithBigInts({ version: 1, copper: 500, lastTickAt: 1000 }))).toBeNull()
  })

  // A save missing any of these fields is refused.
  it.each(['playerHeroId', 'fightResult', 'fights', 'mail'] as const)('gives null for a save with no %s field', (field) => {
    const { [field]: _missing, ...game } = createNewGame(1000)
    expect(readSave(stringifyWithBigInts(game))).toBeNull()
  })
})

// The pirate mercenary was added without a new save version: a save from before it has no 'pirate'
// in its troop counts, which must read as 0 pirates (not as a missing number that breaks the sums).
describe('troop counts saved before a kind of troop was added', () => {
  /** A count from before the pirate: the four older kinds only. */
  const oldCount = () => ({ rifleman: 1, guard: 2, mortarman: 0, priest: 1 })

  /** A save whose every troop count was written before the pirate existed. */
  const saveFromBeforeThePirate = (): string => {
    const game = createNewGame(1000)
    const data = JSON.parse(writeSave(game))
    data.map.villages = data.map.villages.map((village: object) => ({ ...village, troops: oldCount(), escort: oldCount() }))
    data.map.convoys = [{ id: 'c1', troops: oldCount() }]
    data.fights = [{ id: 'f1', troops: oldCount(), battle: { units: [], reserveTroops: oldCount() } }]
    data.fightResult = { fight: 'f0', troopsLost: oldCount(), battle: { units: [], reserveTroops: oldCount() } }
    return stringifyWithBigInts(data)
  }

  it('reads every missing kind as 0, keeps the counts that were there and keeps the save version', () => {
    const read = readSave(saveFromBeforeThePirate())!
    expect(read.version).toBe(createNewGame(1000).version)
    const expected = { ...oldCount(), pirate: 0 }
    for (const village of read.map.villages) {
      expect(village.troops).toEqual(expected)
      expect(village.escort).toEqual(expected)
    }
    expect(read.map.convoys[0].troops).toEqual(expected)
    expect(read.fights[0].troops).toEqual(expected)
    expect(read.fights[0].battle?.reserveTroops).toEqual(expected)
    expect(read.fightResult?.troopsLost).toEqual(expected)
    expect(read.fightResult?.battle.reserveTroops).toEqual(expected)
  })
})

// The hospital and the community center (and later the farm and the apothecary) were added without a new save version:
// a save from before them has no count for them in its villages, which must read
// as 0 of each (not as a missing number that breaks the sums).
describe('building counts saved before a kind of building was added', () => {
  /** The building counts from before the hospital and community center. */
  const oldBuildings = () => ({ copperMine: 3, alchemist: 0, fletcher: 1, mageOutpost: 0, temple: 2, garrison: 1, stable: 0 })

  /** A save whose every village was written before the two new buildings existed. */
  const saveFromBeforeHospitals = (): string => {
    const data = JSON.parse(writeSave(createNewGame(1000)))
    data.map.villages = data.map.villages.map((village: object) => ({ ...village, buildings: oldBuildings() }))
    return stringifyWithBigInts(data)
  }

  it('reads every missing kind as 0, keeps the counts that were there and keeps the save version', () => {
    const read = readSave(saveFromBeforeHospitals())!
    for (const village of read.map.villages) {
      expect(village.buildings).toEqual({ ...oldBuildings(), hospital: 0, communityCenter: 0, farm: 0, apothecary: 0 })
    }
    expect(read.version).toBe(createNewGame(1000).version)
  })
})

// Food and medicine (farms and apothecaries) were added without a new save version:
// every pile of resources or supplies in a save from before them has no food or medicine,
// which must read as 0 of each (not as a missing number that breaks the sums).
describe('resource piles saved before food and medicine were added', () => {
  /** A pile of resources from before food and medicine: the five older kinds only. */
  const oldResources = () => ({ copper: 7, gunpowder: 1, arrows: 2, reverence: 3, crystals: 4 })
  /** A pile of supplies from before food and medicine: the four older kinds only. */
  const oldSupplies = () => ({ gunpowder: 1, arrows: 2, reverence: 3, crystals: 4 })

  /** A save whose village stores, convoy loads, kingdom supplies and port stockpile were written before food and medicine. */
  const saveFromBeforeFood = (): string => {
    const data = JSON.parse(writeSave(createNewGame(1000)))
    data.map.villages = data.map.villages.map((village: object) => ({ ...village, stored: oldResources(), stockpile: oldResources() }))
    data.map.convoys = [{ id: 'c1', load: oldResources() }]
    data.map.supplies = oldSupplies()
    data.port.stockpile = oldResources()
    return stringifyWithBigInts(data)
  }

  it('reads every pile with 0 food and 0 medicine, keeps what was there and keeps the save version', () => {
    const read = readSave(saveFromBeforeFood())!
    expect(read.version).toBe(createNewGame(1000).version)
    const resources = { ...oldResources(), food: 0, medicine: 0 }
    for (const village of read.map.villages) {
      expect(village.stored).toEqual(resources)
      expect(village.stockpile).toEqual(resources)
    }
    expect(read.map.convoys[0].load).toEqual(resources)
    expect(read.map.supplies).toEqual({ ...oldSupplies(), food: 0, medicine: 0 })
    expect(read.port.stockpile).toEqual(resources)
  })

  it('keeps food and medicine that a save already has', () => {
    const game = createNewGame(1000)
    const withFood = { ...game, map: { ...game.map, supplies: { ...game.map.supplies, food: 4, medicine: 2 } } }
    expect(readSave(writeSave(withFood))?.map.supplies).toEqual(withFood.map.supplies)
  })
})

// The open towns (map.openTowns, see map/townUnlocks.ts) were added without a new save version:
// a save from before them only counts boss wins, and the towns those wins opened must stay open.
describe('open towns saved before the map kept them', () => {
  /** A save from before map.openTowns, with this many boss wins. */
  const saveFromBeforeOpenTowns = (bossWins: number): string => {
    const data = JSON.parse(writeSave(createNewGame(1000)))
    delete data.map.openTowns
    data.map.bossWins = bossWins
    return stringifyWithBigInts(data)
  }

  it('fills them in from the boss wins, the old way (the port on the second win), and keeps the save version', () => {
    expect(readSave(saveFromBeforeOpenTowns(0))!.map.openTowns).toEqual(['v4'])
    expect(readSave(saveFromBeforeOpenTowns(3))!.map.openTowns).toEqual(['v4', 'v1', 'port', 'v2'])
    expect(readSave(saveFromBeforeOpenTowns(3))!.version).toBe(createNewGame(1000).version)
  })

  it('keeps the open towns a save already has', () => {
    const game = createNewGame(1000)
    const opened = { ...game, map: { ...game.map, openTowns: ['v4', 'v5', 'port'] } }
    expect(readSave(writeSave(opened))?.map.openTowns).toEqual(['v4', 'v5', 'port'])
  })
})
