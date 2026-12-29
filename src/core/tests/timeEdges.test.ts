/**
 * Ticks and resumes with odd times.
 *
 * The time on a tick or resume comes from the browser's clock, and a browser
 * clock can do odd things: jump back (the user changes the time), repeat the
 * same moment, or (through a bug somewhere) give NaN, "not a number". The ship
 * glide once crashed the whole page on a time a hair below 0, so these tests
 * feed every clock in the game (income, world map, port, mail, inn) such
 * times and check nothing throws and no clock is spoiled.
 */
import { describe, expect, it } from 'vitest'
import { applyAction } from '../applyAction'
import { createNewGame, type GameState } from '../gameState'
import { LOCAL_PLAYER } from '../actions'

const START = 1_766_282_400_000 // a fixed moment, in milliseconds
const HOUR = 60 * 60 * 1000

/** A tick at this moment. */
const tickAt = (now: number) => ({ type: 'tick', now, player: LOCAL_PLAYER }) as const
/** Opening the game again at this moment. */
const resumeAt = (now: number) => ({ type: 'resume', now, player: LOCAL_PLAYER }) as const

/** Every clock the game keeps, so a test can check they are all real numbers. */
const clocksOf = (state: GameState): number[] => {
  return [state.lastTickAt, state.map.clock, state.port.clock, state.mail.clock, state.recruitsRefreshAt]
}

/** A game that has run for an hour, so every clock has moved at least once. */
const gameAfterAnHour = (): GameState => {
  return applyAction(createNewGame(START), tickAt(START + HOUR))
}

describe('a tick or resume at an odd time', () => {
  it('a tick with NaN for the time changes nothing and throws nothing', () => {
    const game = gameAfterAnHour()
    expect(applyAction(game, tickAt(Number.NaN))).toEqual(game)
  })

  it('a resume with NaN for the time changes nothing and throws nothing', () => {
    const game = gameAfterAnHour()
    expect(applyAction(game, resumeAt(Number.NaN))).toEqual(game)
  })

  it('a tick at the very same moment as the last one pays nothing and keeps every clock', () => {
    const game = gameAfterAnHour()
    const after = applyAction(game, tickAt(game.lastTickAt))
    expect(after.copper).toBe(game.copper)
    expect(clocksOf(after)).toEqual(clocksOf(game))
  })

  it('a tick a hair before the last one (the clock went back a little) pays nothing and keeps every clock a real number', () => {
    const game = gameAfterAnHour()
    const after = applyAction(game, tickAt(game.lastTickAt - 0.5))
    expect(after.copper).toBe(game.copper)
    expect(clocksOf(after).every(Number.isFinite)).toBe(true)
  })

  it('a resume a day earlier than the last tick pays nothing and throws nothing', () => {
    const game = gameAfterAnHour()
    const after = applyAction(game, resumeAt(game.lastTickAt - 24 * HOUR))
    expect(after.copper).toBe(game.copper)
    expect(clocksOf(after).every(Number.isFinite)).toBe(true)
  })

  it('a tick then a normal tick after a NaN one still pays as usual', () => {
    const game = gameAfterAnHour()
    const afterNaN = applyAction(game, tickAt(Number.NaN))
    const later = applyAction(afterNaN, tickAt(game.lastTickAt + 5_000))
    expect(later.copper - game.copper).toBe(5n)
  })
})
