import { describe, expect, it } from 'vitest'
import { readSave, writeSave } from './saveFormat'
import { createNewGame } from './gameState'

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
})
