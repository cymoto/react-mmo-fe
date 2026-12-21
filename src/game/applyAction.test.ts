import { describe, expect, it } from 'vitest'
import { applyAction } from './applyAction'
import { createNewGame } from './gameState'
import { LOCAL_PLAYER } from './actions'
import { RECRUITS_PER_REFRESH, recruitPrice, ROSTER_SLOTS } from './inn'
import { makeTestAdventurer } from './testAdventurer'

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

const HOUR = 60 * 60 * 1000

describe('buyBuilding', () => {
  const buyMine = { type: 'buyBuilding', building: 'mine', player: LOCAL_PLAYER } as const

  it('starts with no Mines', () => {
    expect(createNewGame(START).buildings.mine).toBe(0)
  })

  it('takes the price and adds a Mine when you can afford it', () => {
    const game = { ...createNewGame(START), copper: 12_000 }
    const after = applyAction(game, buyMine)
    expect(after.buildings.mine).toBe(1)
    expect(after.copper).toBe(2_000)
  })

  it('charges the higher price for the next Mine', () => {
    const game = { ...createNewGame(START), copper: 11_500, buildings: { mine: 1 } }
    const after = applyAction(game, buyMine)
    expect(after.buildings.mine).toBe(2)
    expect(after.copper).toBe(0)
  })

  it('changes nothing when you cannot afford it', () => {
    const game = { ...createNewGame(START), copper: 9_999 }
    expect(applyAction(game, buyMine)).toEqual(game)
  })

  it('makes the next ticks pay more', () => {
    const game = { ...createNewGame(START), copper: 10_000 }
    const bought = applyAction(game, buyMine)
    const after = applyAction(bought, { type: 'tick', now: START + 10_000, player: LOCAL_PLAYER })
    expect(after.copper).toBe(20)
  })
})

describe('resume', () => {
  const resumeAt = (now: number) => ({ type: 'resume', now, player: LOCAL_PLAYER }) as const

  it('pays for each whole second the game was closed', () => {
    const game = { ...createNewGame(START), copper: 7 }
    const after = applyAction(game, resumeAt(START + 60_000))
    expect(after.copper).toBe(67)
    expect(after.lastTickAt).toBe(START + 60_000)
  })

  it('pays at the current income, Mines included', () => {
    const game = { ...createNewGame(START), buildings: { mine: 2 } }
    const after = applyAction(game, resumeAt(START + 10_000))
    expect(after.copper).toBe(30)
  })

  it('pays for at most 8 hours away', () => {
    const game = createNewGame(START)
    const after = applyAction(game, resumeAt(START + 20 * HOUR))
    expect(after.copper).toBe(8 * 60 * 60)
  })

  it('remembers what was earned and for how long, to show on Home', () => {
    const game = createNewGame(START)
    const after = applyAction(game, resumeAt(START + 90_000))
    expect(after.awayEarnings).toEqual({ copper: 90, seconds: 90 })
  })

  it('counts only up to 8 hours in the time away', () => {
    const game = createNewGame(START)
    const after = applyAction(game, resumeAt(START + 20 * HOUR))
    expect(after.awayEarnings).toEqual({ copper: 8 * 60 * 60, seconds: 8 * 60 * 60 })
  })

  it('shows nothing when less than a second passed', () => {
    const game = createNewGame(START)
    const after = applyAction(game, resumeAt(START + 500))
    expect(after.copper).toBe(0)
    expect(after.awayEarnings).toBeNull()
  })

  it('pays nothing if the clock went backwards', () => {
    const game = { ...createNewGame(START), copper: 7 }
    const after = applyAction(game, resumeAt(START - 60_000))
    expect(after.copper).toBe(7)
    expect(after.awayEarnings).toBeNull()
    expect(after.lastTickAt).toBe(START - 60_000)
  })
})

describe('dismissAwayEarnings', () => {
  it('clears the away earnings message and keeps the copper', () => {
    const game = { ...createNewGame(START), copper: 90, awayEarnings: { copper: 90, seconds: 90 } }
    const after = applyAction(game, { type: 'dismissAwayEarnings', player: LOCAL_PLAYER })
    expect(after.awayEarnings).toBeNull()
    expect(after.copper).toBe(90)
  })
})

describe('the inn on tick and resume', () => {
  it('rolls the first recruits on the first tick of a new game', () => {
    const game = createNewGame(START)
    const after = applyAction(game, { type: 'tick', now: START + 1_000, player: LOCAL_PLAYER })
    expect(after.recruits).toHaveLength(RECRUITS_PER_REFRESH)
  })

  it('rolls new recruits when the game is opened after the refresh time', () => {
    const ticked = applyAction(createNewGame(START), { type: 'tick', now: START, player: LOCAL_PLAYER })
    const after = applyAction(ticked, resumeAt(ticked.recruitsRefreshAt + 5_000))
    expect(after.recruits).not.toEqual(ticked.recruits)
  })

  const resumeAt = (now: number) => ({ type: 'resume', now, player: LOCAL_PLAYER }) as const
})

describe('hireRecruit', () => {
  /** A game with copper to spend and its first recruits rolled. */
  function gameAtInn(copper: number) {
    const game = { ...createNewGame(START), copper }
    return applyAction(game, { type: 'tick', now: START, player: LOCAL_PLAYER })
  }
  const hire = (recruit: string) => ({ type: 'hireRecruit', recruit, player: LOCAL_PLAYER }) as const

  it('moves the recruit onto the roster and takes the price', () => {
    const game = gameAtInn(100_000)
    const recruit = game.recruits[0]
    const after = applyAction(game, hire(recruit.id))
    expect(after.adventurers).toEqual([recruit])
    expect(after.recruits).not.toContainEqual(recruit)
    expect(after.copper).toBe(100_000 - recruitPrice(game, recruit))
  })

  it('changes nothing when you cannot afford the recruit', () => {
    const game = gameAtInn(0)
    expect(applyAction(game, hire(game.recruits[0].id))).toEqual(game)
  })

  it('changes nothing when the roster is full', () => {
    const fullRoster = Array.from({ length: ROSTER_SLOTS }, (_, i) => makeTestAdventurer({ id: `x${i}` }))
    const game = { ...gameAtInn(100_000), adventurers: fullRoster }
    expect(applyAction(game, hire(game.recruits[0].id))).toEqual(game)
  })

  it('changes nothing for a recruit that is not on the list', () => {
    const game = gameAtInn(100_000)
    expect(applyAction(game, hire('nobody'))).toEqual(game)
  })
})

describe('dismissAdventurer', () => {
  it('takes the adventurer off the roster', () => {
    const game = { ...createNewGame(START), adventurers: [makeTestAdventurer({ id: 'a1' }), makeTestAdventurer({ id: 'a2' })] }
    const after = applyAction(game, { type: 'dismissAdventurer', adventurer: 'a1', player: LOCAL_PLAYER })
    expect(after.adventurers.map((adventurer) => adventurer.id)).toEqual(['a2'])
  })
})

describe('Charisma and the shop', () => {
  it('takes the Charisma discount off the Mine price', () => {
    const charmer = makeTestAdventurer({ stats: { ...makeTestAdventurer().stats, charisma: 10 } })
    const game = { ...createNewGame(START), copper: 9_000, adventurers: [charmer] }
    const after = applyAction(game, { type: 'buyBuilding', building: 'mine', player: LOCAL_PLAYER })
    expect(after.buildings.mine).toBe(1)
    expect(after.copper).toBe(0)
  })
})
