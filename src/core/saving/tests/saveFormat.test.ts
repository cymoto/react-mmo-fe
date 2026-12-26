/**
 * Writing a game state as text and reading it back, and which saves it refuses.
 * Saves from before version 34 (the fresh start, when every player made their own character)
 * have no upgrade: they read as no save, so the game starts fresh.
 */
import { describe, expect, it } from 'vitest'
import { readSave, writeSave } from '../saveFormat'
import { stringifyWithBigInts } from '../bigintJson'
import { createNewGame } from '../../gameState'
import { makeTestAdventurer } from '../../../heroes/tests/testAdventurer'
import { gameOnQuest } from '../../tests/gameOnQuest'

describe('save format', () => {
  it('reads back exactly what it wrote', () => {
    const game = { ...createNewGame(1000), copper: 123n }
    expect(readSave(writeSave(game))).toEqual(game)
  })

  it('gives null for text that is not a save', () => {
    expect(readSave('not json')).toBeNull()
    expect(readSave('{"hello": 1}')).toBeNull()
  })

  it('gives null for a save from an unknown version', () => {
    const text = stringifyWithBigInts({ ...createNewGame(1000), version: 999 })
    expect(readSave(text)).toBeNull()
  })

  it('keeps a quest under way when reading back a save', () => {
    const onQuest = gameOnQuest()
    expect(onQuest.activeQuest).not.toBeNull()
    expect(readSave(writeSave(onQuest))).toEqual(onQuest)
  })

  it('keeps the roster when reading back a save', () => {
    const game = { ...createNewGame(1000), adventurers: [makeTestAdventurer()] }
    expect(readSave(writeSave(game))).toEqual(game)
  })

  it('reads an older save as no save at all, so the game starts fresh (n: every old save is cleared)', () => {
    expect(readSave(stringifyWithBigInts({ ...createNewGame(1000), version: 33 }))).toBeNull()
    expect(readSave(stringifyWithBigInts({ version: 1, copper: 500, lastTickAt: 1000 }))).toBeNull()
  })

  it('keeps your own character when reading back a save', () => {
    const game = { ...createNewGame(1000), adventurers: [makeTestAdventurer()], playerHeroId: 'a1' }
    expect(readSave(writeSave(game))).toEqual(game)
  })

  it('gives null for a save with no word on your own character', () => {
    const { playerHeroId: _you, ...game } = createNewGame(1000)
    expect(readSave(stringifyWithBigInts(game))).toBeNull()
  })

  it('gives null for a save with no fight result field', () => {
    const { fightResult: _r, ...game } = createNewGame(1000)
    expect(readSave(stringifyWithBigInts(game))).toBeNull()
  })

  it('gives null for a save with no list of fights', () => {
    const { fights: _fights, ...game } = createNewGame(1000)
    expect(readSave(stringifyWithBigInts(game))).toBeNull()
  })

  it('gives null for a save with no inbox', () => {
    const { mail: _mail, ...game } = createNewGame(1000)
    expect(readSave(stringifyWithBigInts(game))).toBeNull()
  })
})

// The pirate mercenary was added without a new save version: a save from before it has no 'pirate'
// in its troop counts, which must read as 0 pirates (not as a missing number that breaks the sums).
describe('troop counts saved before a kind of troop was added', () => {
  /** A count from before the pirate: the four older kinds only. */
  const oldCount = () => ({ rifleman: 1, guard: 2, mortarman: 0, priest: 1 })

  /** A save whose every troop count was written before the pirate existed. */
  function saveFromBeforeThePirate(): string {
    const game = createNewGame(1000)
    const data = JSON.parse(writeSave(game))
    data.map.villages = data.map.villages.map((village: object) => ({ ...village, troops: oldCount(), escort: oldCount() }))
    data.map.convoys = [{ id: 'c1', troops: oldCount() }]
    data.fights = [{ id: 'f1', troops: oldCount(), battle: { units: [], reserveTroops: oldCount() } }]
    data.fightResult = { fight: 'f0', troopsLost: oldCount(), battle: { units: [], reserveTroops: oldCount() } }
    return stringifyWithBigInts(data)
  }

  it('reads every missing kind as 0 and keeps the counts that were there', () => {
    const read = readSave(saveFromBeforeThePirate())!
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

  it('keeps the same save version', () => {
    expect(readSave(saveFromBeforeThePirate())?.version).toBe(createNewGame(1000).version)
  })
})
