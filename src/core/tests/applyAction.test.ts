import { describe, expect, it } from 'vitest'
import { applyAction } from '../applyAction'
import { STARTING_COPPER } from '../../config/startingGame'
import { createNewGame, type GameState } from '../gameState'
import { LOCAL_PLAYER, type Action } from '../actions'
import { QUEST_BOARD_SIZE } from '../../quests/questBoard'
import { RECRUITS_PER_REFRESH, recruitPrice, ROSTER_SLOTS } from '../../heroes/inn'
import { emptySupplies } from '../../map/resources'
import { makeTestAdventurer } from '../../heroes/tests/testAdventurer'
import { subtractMoney, toMoney } from '../../economy/money'

const START = 1_766_282_400_000 // a fixed moment, in milliseconds
const HOUR = 60 * 60 * 1000

/** A tick at this moment. */
const tickAt = (now: number) => ({ type: 'tick', now, player: LOCAL_PLAYER }) as const
/** Opening the game again at this moment. */
const resumeAt = (now: number) => ({ type: 'resume', now, player: LOCAL_PLAYER }) as const

/** A new game with no money, so a test can count exactly what comes in. */
function newGame(now: number): GameState {
  return { ...createNewGame(now), copper: 0n }
}

describe('createNewGame', () => {
  it('starts with the starting money and the clock at the start time', () => {
    const game = createNewGame(START)
    expect(game.copper).toBe(STARTING_COPPER)
    expect(game.lastTickAt).toBe(START)
  })
})

describe('tick', () => {
  it('adds 1 copper for each whole second that passed', () => {
    const game = newGame(START)
    const after = applyAction(game, tickAt(START + 5_000))
    expect(after.copper).toBe(5n)
  })

  it('keeps the leftover part of a second for the next tick', () => {
    const game = newGame(START)
    const first = applyAction(game, tickAt(START + 1_500))
    const second = applyAction(first, tickAt(START + 2_000))
    expect(first.copper).toBe(1n)
    expect(second.copper).toBe(2n)
  })

  it('earns nothing if less than a second passed', () => {
    const game = newGame(START)
    const after = applyAction(game, tickAt(START + 999))
    expect(after.copper).toBe(0n)
  })

  it('earns nothing and resets the clock if the clock went backwards', () => {
    const game = newGame(START)
    const after = applyAction(game, tickAt(START - 10_000))
    expect(after.copper).toBe(0n)
    expect(after.lastTickAt).toBe(START - 10_000)
  })

  it('does not change the state it was given', () => {
    const game = newGame(START)
    applyAction(game, tickAt(START + 5_000))
    expect(game.copper).toBe(0n)
  })
})

describe('resume', () => {
  it('pays for each whole second the game was closed', () => {
    const game = { ...newGame(START), copper: 7n }
    const after = applyAction(game, resumeAt(START + 60_000))
    expect(after.copper).toBe(67n)
    expect(after.lastTickAt).toBe(START + 60_000)
  })

  it('pays for at most 8 hours away', () => {
    const game = newGame(START)
    const after = applyAction(game, resumeAt(START + 20 * HOUR))
    expect(after.copper).toBe(toMoney(8 * 60 * 60))
  })

  it('remembers what was earned and for how long, to show on Home', () => {
    const game = newGame(START)
    const after = applyAction(game, resumeAt(START + 90_000))
    expect(after.awayEarnings).toMatchObject({ copper: 90n, seconds: 90 })
  })

  it('counts only up to 8 hours in the time away', () => {
    const game = newGame(START)
    const after = applyAction(game, resumeAt(START + 20 * HOUR))
    expect(after.awayEarnings).toMatchObject({ copper: toMoney(8 * 60 * 60), seconds: 8 * 60 * 60 })
  })

  it('shows nothing when less than a second passed', () => {
    const game = newGame(START)
    const after = applyAction(game, resumeAt(START + 500))
    expect(after.copper).toBe(0n)
    expect(after.awayEarnings).toBeNull()
  })

  it('pays nothing if the clock went backwards', () => {
    const game = { ...newGame(START), copper: 7n }
    const after = applyAction(game, resumeAt(START - 60_000))
    expect(after.copper).toBe(7n)
    expect(after.awayEarnings).toBeNull()
    expect(after.lastTickAt).toBe(START - 60_000)
  })
})

describe('dismissAwayEarnings', () => {
  it('clears the away earnings message and keeps the copper', () => {
    const game = { ...newGame(START), copper: 90n, awayEarnings: { copper: 90n, seconds: 90, supplies: emptySupplies(), convoys: 0, robbed: 0, raidsBeaten: 0, raidsLost: 0 } }
    const after = applyAction(game, { type: 'dismissAwayEarnings', player: LOCAL_PLAYER })
    expect(after.awayEarnings).toBeNull()
    expect(after.copper).toBe(90n)
  })
})

describe('the inn on tick and resume', () => {
  it('rolls the first recruits on the first tick of a new game', () => {
    const game = newGame(START)
    const after = applyAction(game, tickAt(START + 1_000))
    expect(after.recruits).toHaveLength(RECRUITS_PER_REFRESH)
  })

  it('rolls new recruits when the game is opened after the refresh time', () => {
    const ticked = applyAction(newGame(START), tickAt(START))
    const after = applyAction(ticked, resumeAt(ticked.recruitsRefreshAt + 5_000))
    expect(after.recruits).not.toEqual(ticked.recruits)
  })
})

describe('hireRecruit', () => {
  /** A game with copper to spend and its first recruits rolled. */
  function gameAtInn(copper: bigint) {
    const game = { ...newGame(START), copper }
    return applyAction(game, tickAt(START))
  }
  const hire = (recruit: string) => ({ type: 'hireRecruit', recruit, player: LOCAL_PLAYER }) as const

  it('moves the recruit onto the roster and takes the price', () => {
    const game = gameAtInn(100_000n)
    const recruit = game.recruits[0]
    const after = applyAction(game, hire(recruit.id))
    expect(after.adventurers).toEqual([recruit])
    expect(after.recruits).not.toContainEqual(recruit)
    expect(after.copper).toBe(subtractMoney(100_000n, recruitPrice(recruit)))
  })

  it('changes nothing when you cannot afford the recruit', () => {
    const game = gameAtInn(0n)
    expect(applyAction(game, hire(game.recruits[0].id))).toEqual(game)
  })

  it('changes nothing when the roster is full', () => {
    const fullRoster = Array.from({ length: ROSTER_SLOTS }, (_, i) => makeTestAdventurer({ id: `x${i}` }))
    const game = { ...gameAtInn(100_000n), adventurers: fullRoster }
    expect(applyAction(game, hire(game.recruits[0].id))).toEqual(game)
  })

  it('changes nothing for a recruit that is not on the list', () => {
    const game = gameAtInn(100_000n)
    expect(applyAction(game, hire('nobody'))).toEqual(game)
  })
})

describe('dismissAdventurer', () => {
  it('takes the adventurer off the roster', () => {
    const game = { ...newGame(START), adventurers: [makeTestAdventurer({ id: 'a1' }), makeTestAdventurer({ id: 'a2' })] }
    const after = applyAction(game, { type: 'dismissAdventurer', adventurer: 'a1', player: LOCAL_PLAYER })
    expect(after.adventurers.map((adventurer) => adventurer.id)).toEqual(['a2'])
  })
})


describe('what catches up when time passes', () => {
  it('a tick moves the world map and the mail up to now, and fills the quest board', () => {
    const after = applyAction(newGame(START), tickAt(START + 2 * HOUR))
    expect(after.map.clock).toBe(START + 2 * HOUR)
    expect(after.mail.clock).toBe(START + 2 * HOUR)
    expect(after.questOffers).toHaveLength(QUEST_BOARD_SIZE)
  })

  it('opening the game again does the same', () => {
    const after = applyAction(newGame(START), resumeAt(START + 2 * HOUR))
    expect(after.map.clock).toBe(START + 2 * HOUR)
    expect(after.mail.clock).toBe(START + 2 * HOUR)
    expect(after.recruits).toHaveLength(RECRUITS_PER_REFRESH)
    expect(after.questOffers).toHaveLength(QUEST_BOARD_SIZE)
  })

  it('gives the same game for the same ticks (the dice are seeded)', () => {
    const play = () => [1, 2, 3].reduce((game, hours) => applyAction(game, tickAt(START + hours * HOUR)), createNewGame(START, 9))
    expect(play()).toEqual(play())
  })
})

describe('battle commands', () => {
  const battleCommands: Action[] = [
    { type: 'moveUnit', quest: 'q1', unit: 'a1', to: { x: 1, y: 1 }, player: LOCAL_PLAYER },
    { type: 'cancelMove', quest: 'q1', unit: 'a1', player: LOCAL_PLAYER },
    { type: 'attackUnit', quest: 'q1', unit: 'a1', target: 'e1', player: LOCAL_PLAYER },
    { type: 'castSpell', quest: 'q1', unit: 'a1', spell: 'firebolt', target: 'e1', player: LOCAL_PLAYER },
    { type: 'castSpellAt', quest: 'q1', unit: 'a1', spell: 'fireball', at: { x: 2, y: 2 }, player: LOCAL_PLAYER },
    { type: 'waitUnit', quest: 'q1', unit: 'a1', player: LOCAL_PLAYER },
    { type: 'endTurn', quest: 'q1', player: LOCAL_PLAYER },
    { type: 'answerParry', quest: 'q1', keys: ['up'], player: LOCAL_PLAYER },
  ]

  it('change nothing when no quest is under way', () => {
    const game = newGame(START)
    for (const command of battleCommands) expect(applyAction(game, command)).toBe(game)
  })
})

describe('markMailRead', () => {
  it('marks every letter in the inbox as read', () => {
    const game = newGame(START)
    const letter = { id: 'm1', read: false } as unknown as GameState['mail']['letters'][number]
    const withMail = { ...game, mail: { ...game.mail, letters: [letter, { ...letter, id: 'm2' }] } }
    const after = applyAction(withMail, { type: 'markMailRead', player: LOCAL_PLAYER })
    expect(after.mail.letters.map((each) => each.read)).toEqual([true, true])
  })
})

describe('an action this version does not know', () => {
  it('changes nothing (like an old saved switchWeapon), even one named like a built-in object function', () => {
    const game = newGame(START)
    for (const type of ['switchWeapon', 'toString', 'constructor']) {
      expect(applyAction(game, { type, player: LOCAL_PLAYER } as unknown as Action)).toBe(game)
    }
  })
})
