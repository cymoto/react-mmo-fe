import { describe, expect, it } from 'vitest'
import { pickNewerSave } from '../cloudSave'
import { createNewGame } from '../../gameState'

describe('pickNewerSave', () => {
  const older = { ...createNewGame(1000), lastTickAt: 5_000 }
  const newer = { ...createNewGame(1000), lastTickAt: 9_000 }

  it('keeps whichever save was played last', () => {
    expect(pickNewerSave(older, newer)).toBe(newer)
    expect(pickNewerSave(newer, older)).toBe(newer)
  })

  it('keeps this browser’s save when there is none online, and the online one when this browser has none', () => {
    expect(pickNewerSave(older, null)).toBe(older)
    expect(pickNewerSave(null, newer)).toBe(newer)
    expect(pickNewerSave(null, null)).toBeNull()
  })

  it('keeps this browser’s save on a tie', () => {
    const same = { ...newer }
    expect(pickNewerSave(same, newer)).toBe(same)
  })
})
