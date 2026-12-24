/**
 * Writing a game state as text and reading it back, and which saves it refuses.
 * (Upgrading old saves is tested beside each upgrade, in ../saveUpgrades/tests/.)
 */
import { describe, expect, it } from 'vitest'
import { readSave, writeSave } from '../saveFormat'
import { createNewGame } from '../../gameState'
import { makeTestAdventurer } from '../../../heroes/tests/testAdventurer'
import { gameOnQuest } from '../../tests/gameOnQuest'

describe('save format', () => {
  it('reads back exactly what it wrote', () => {
    const game = { ...createNewGame(1000), copper: 123 }
    expect(readSave(writeSave(game))).toEqual(game)
  })

  it('gives null for text that is not a save', () => {
    expect(readSave('not json')).toBeNull()
    expect(readSave('{"hello": 1}')).toBeNull()
  })

  it('gives null for a save from an unknown version', () => {
    const text = JSON.stringify({ ...createNewGame(1000), version: 999 })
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

  it('reads a version 30 save from before the fight result was added, as having no result', () => {
    const { fightResult: _r, ...game } = createNewGame(1000)
    expect(readSave(JSON.stringify(game))?.fightResult ?? null).toBeNull()
  })

  it('gives null for a save with no list of fights', () => {
    const { fights: _fights, ...game } = createNewGame(1000)
    expect(readSave(JSON.stringify(game))).toBeNull()
  })

  it('gives null for a save with no inbox', () => {
    const { mail: _mail, ...game } = createNewGame(1000)
    expect(readSave(JSON.stringify(game))).toBeNull()
  })
})
