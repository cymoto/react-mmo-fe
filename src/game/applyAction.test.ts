import { describe, expect, it } from 'vitest'
import { applyAction } from './applyAction'
import { createNewGame } from './gameState'
import { LOCAL_PLAYER } from './actions'

const START = 1_766_282_400_000 // a fixed moment, in milliseconds

describe('createNewGame', () => {
  it('starts with no copper and the clock at the start time', () => {
    const game = createNewGame(START)
    expect(game.copper).toBe(0)
    expect(game.lastTickAt).toBe(START)
  })
})

describe('tick', () => {
  it('adds 1 copper for each whole second that passed', () => {
    const game = createNewGame(START)
    const after = applyAction(game, { type: 'tick', now: START + 5_000, player: LOCAL_PLAYER })
    expect(after.copper).toBe(5)
  })

  it('keeps the leftover part of a second for the next tick', () => {
    const game = createNewGame(START)
    const first = applyAction(game, { type: 'tick', now: START + 1_500, player: LOCAL_PLAYER })
    const second = applyAction(first, { type: 'tick', now: START + 2_000, player: LOCAL_PLAYER })
    expect(first.copper).toBe(1)
    expect(second.copper).toBe(2)
  })

  it('earns nothing if less than a second passed', () => {
    const game = createNewGame(START)
    const after = applyAction(game, { type: 'tick', now: START + 999, player: LOCAL_PLAYER })
    expect(after.copper).toBe(0)
  })

  it('earns nothing and resets the clock if the clock went backwards', () => {
    const game = createNewGame(START)
    const after = applyAction(game, { type: 'tick', now: START - 10_000, player: LOCAL_PLAYER })
    expect(after.copper).toBe(0)
    expect(after.lastTickAt).toBe(START - 10_000)
  })

  it('does not change the state it was given', () => {
    const game = createNewGame(START)
    applyAction(game, { type: 'tick', now: START + 5_000, player: LOCAL_PLAYER })
    expect(game.copper).toBe(0)
  })
})

describe('resume', () => {
  it('moves the clock to now without paying for time away (away earnings come in phase 2)', () => {
    const game = { ...createNewGame(START), copper: 7 }
    const after = applyAction(game, { type: 'resume', now: START + 60_000, player: LOCAL_PLAYER })
    expect(after.copper).toBe(7)
    expect(after.lastTickAt).toBe(START + 60_000)
  })
})
