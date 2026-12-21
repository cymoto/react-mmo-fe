import { describe, expect, it } from 'vitest'
import { readSave, writeSave } from './saveFormat'
import { createNewGame, SAVE_VERSION } from './gameState'

describe('save format', () => {
  it('reads back exactly what it wrote', () => {
    const game = { ...createNewGame(1000), copper: 123, buildings: { mine: 2 } }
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

  it('upgrades a version 1 save (from before the shop) and keeps its copper', () => {
    const oldSave = JSON.stringify({ version: 1, copper: 500, lastTickAt: 1000 })
    expect(readSave(oldSave)).toEqual({
      version: SAVE_VERSION,
      copper: 500,
      lastTickAt: 1000,
      buildings: { mine: 0 },
      awayEarnings: null,
    })
  })
})
