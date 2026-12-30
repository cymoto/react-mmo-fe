/**
 * Boarding (see boarding.ts and boardingBattle.ts): a ship beside an enemy ship picks
 * Board, and the fight is played out on the boarded ship's deck as a grid battle.
 * When it ends, the sea battle goes on with the ship taken or the boarders lost.
 */
import { describe, expect, it } from 'vitest'
import { withResult, type Battle } from '../../../battle/battleState'
import { DEFAULT_CAPTAIN_KIND, defaultCaptainId, playgroundCaptainUnit } from '../../../battle/boarding/deckCrew'
import { DECK_SIZE } from '../../../config/boarding'
import { BOARDING_MAX_CHANCE, BOARDING_MIN_CHANCE, DEFAULT_SHIP_KIND } from '../../../config/naval'
import type { BattleCommand } from '../../../core/battleCommands'
import { boardingChance, boardingTargets, boardShip } from '../boarding'
import { runBoardingCommand } from '../boardingBattle'
import { runNavalCommand } from '../../commands'
import { findShip, type NavalBattle } from '../../navalBattle'
import { makeTestBattle, makeTestShip } from '../../tests/testNaval'

const captain = playgroundCaptainUnit('captain-p1')
const boarder = makeTestShip({ id: 'p1', tile: { x: 5, y: 5 }, riflemen: 6, crew: 8, captain })
const prize = makeTestShip({ id: 'e1', side: 'enemy', tile: { x: 6, y: 5 }, riflemen: 4, crew: 5, hull: 12 })
const backup = makeTestShip({ id: 'e2', side: 'enemy', tile: { x: 12, y: 1 } })

/** A command that knocks out one side's captain on deck, so the deck battle ends at once. */
const captainFalls = (side: 'party' | 'enemy'): BattleCommand => {
  return (deck: Battle) => withResult({ ...deck, units: deck.units.map((unit) => (unit.side === side && unit.captain ? { ...unit, hp: 0 } : unit)) })
}

/** A command that knocks out these units on deck by id (to make casualties). */
const knockOut = (...ids: string[]): BattleCommand => {
  return (deck: Battle) => ({ ...deck, units: deck.units.map((unit) => (ids.includes(unit.id) ? { ...unit, hp: 0 } : unit)) })
}

/** The battle after p1 boards e1. */
const boarded = (ships = [boarder, prize, backup]): NavalBattle => {
  return boardShip(makeTestBattle(ships), 'p1', 'e1')
}

describe('the AI’s boarding odds', () => {
  it('are 50% with equal riflemen, 10% more for each extra rifleman, kept between the limits', () => {
    expect(boardingChance(4, 4)).toBeCloseTo(0.5)
    expect(boardingChance(6, 4)).toBeCloseTo(0.7)
    expect(boardingChance(30, 0)).toBe(BOARDING_MAX_CHANCE)
    expect(boardingChance(0, 30)).toBe(BOARDING_MIN_CHANCE)
  })
})

describe('boarding starts a fight on deck', () => {
  it('starts a grid battle on the boarded ship’s deck: the boarders bring their riflemen and captain, the defenders their riflemen, crew and captain', () => {
    const battle = boarded()
    expect(battle.boarding).toMatchObject({ boarderId: 'p1', targetId: 'e1', enemyShipsLeft: null })
    const deck = battle.boarding!.battle
    expect(deck.map.cols).toBe(DECK_SIZE[DEFAULT_SHIP_KIND.enemy])
    const party = deck.units.filter((unit) => unit.side === 'party')
    expect(party.map((unit) => unit.kind)).toEqual([DEFAULT_CAPTAIN_KIND, ...Array(6).fill('navy_rifleman')])
    const pirates = deck.units.filter((unit) => unit.side === 'enemy')
    expect(pirates.filter((unit) => unit.kind === 'pirate_rifleman')).toHaveLength(4)
    expect(pirates.filter((unit) => unit.kind === 'pirate_deckhand')).toHaveLength(5)
    expect(pirates.filter((unit) => unit.kind === 'pirate_captain')).toHaveLength(1)
  })

  it('ends the boarding ship’s turn, and nothing else happens at sea until the deck fight is over', () => {
    const battle = boarded()
    expect(findShip(battle, 'p1')).toMatchObject({ done: true, riflesFired: true })
    expect(battle.events).toEqual([{ kind: 'boarding', shipId: 'p1', targetId: 'e1', from: boarder.tile, to: prize.tile, outcome: 'starts' }])
    expect(runNavalCommand(battle, { kind: 'endTurn' })).toBe(battle)
  })

  it('needs the ships side by side, a rifleman, and the rifles not fired yet', () => {
    const apart = makeTestBattle([boarder, { ...prize, tile: { x: 7, y: 5 } }])
    expect(boardShip(apart, 'p1', 'e1')).toBe(apart)
    const nobody = makeTestBattle([{ ...boarder, riflemen: 0 }, prize])
    expect(boardShip(nobody, 'p1', 'e1')).toBe(nobody)
    const fired = makeTestBattle([{ ...boarder, riflesFired: true }, prize])
    expect(boardShip(fired, 'p1', 'e1')).toBe(fired)
  })

  it("can't board a ship on its own side, once the battle is over, or while another boarding is on", () => {
    const own = makeTestBattle([boarder, { ...prize, side: 'player' as const }, backup])
    expect(boardShip(own, 'p1', 'e1')).toBe(own)
    const over = { ...makeTestBattle([boarder, prize]), result: 'won' as const }
    expect(boardShip(over, 'p1', 'e1')).toBe(over)
    const busy = boarded()
    expect(boardShip(busy, 'p1', 'e1')).toBe(busy)
  })

  it('can’t board a wall cannon: it is on the beach, not a ship', () => {
    const pirate = makeTestShip({ id: 'e1', side: 'enemy', tile: { x: 1, y: 4 }, riflemen: 9 })
    const wall = makeTestShip({ id: 'w1', kind: 'wall-cannon', tile: { x: 0, y: 4 }, facing: 'up', riflemen: 0, crew: 0 })
    expect(boardingTargets(makeTestBattle([pirate, wall]), pirate)).toEqual([])
  })
})

describe('the boarders win (the enemy captain falls)', () => {
  it('take the ship: it changes sides with 1 rifleman, at most 2 crew and half its hull, and the default captain (no hero)', () => {
    const battle = runBoardingCommand(boarded(), captainFalls('enemy'))
    expect(battle.boarding).toBeNull()
    expect(findShip(battle, 'e1')).toMatchObject({ side: 'player', hull: 6, crew: 2, riflemen: 1, done: true })
    expect(findShip(battle, 'e1')!.captain).toMatchObject({ id: defaultCaptainId('e1'), kind: DEFAULT_CAPTAIN_KIND })
    expect(findShip(battle, 'p1')).toMatchObject({ riflemen: 5, captain })
    expect(battle.events.at(0)).toMatchObject({ kind: 'boarding', outcome: 'taken' })
  })

  it('lose the riflemen who fell on deck, and the prize keeps only the crew still standing', () => {
    const casualties = runBoardingCommand(boarded(), knockOut('troop-rifleman-1', 'troop-rifleman-2', 'pirate-deckhand-1', 'pirate-deckhand-2', 'pirate-deckhand-3', 'pirate-deckhand-4'))
    const battle = runBoardingCommand(casualties, captainFalls('enemy'))
    expect(findShip(battle, 'p1')!.riflemen).toBe(6 - 2 - 1)
    expect(findShip(battle, 'e1')!.crew).toBe(1)
  })

  it('win the sea battle when they take the last enemy ship', () => {
    const battle = runBoardingCommand(boarded([boarder, prize]), captainFalls('enemy'))
    expect(battle.result).toBe('won')
  })

  it('keep the kind the ship was, even when it was saved without one', () => {
    const battle = runBoardingCommand(boarded([boarder, { ...prize, kind: undefined }, backup]), captainFalls('enemy'))
    expect(findShip(battle, 'e1')).toMatchObject({ side: 'player', kind: DEFAULT_SHIP_KIND.enemy })
  })
})

describe('the captain’s items', () => {
  it('go on deck with them, and what they didn’t use comes back aboard with them once the fight is over', () => {
    const carrying = { ...boarder, captain: { ...captain, items: { potion: 2 } } }
    const battle = boarded([carrying, prize, backup])
    expect(battle.boarding!.battle.units.find((unit) => unit.id === 'captain-p1')!.items).toEqual({ potion: 2 })
    // On deck the captain drinks one, then the pirates' captain falls.
    const drinks: BattleCommand = (deck) => ({ ...deck, units: deck.units.map((unit) => (unit.id === 'captain-p1' ? { ...unit, items: { potion: 1 } } : unit)) })
    const after = runBoardingCommand(runBoardingCommand(battle, drinks), captainFalls('enemy'))
    expect(after.boarding).toBeNull()
    expect(findShip(after, 'p1')!.captain!.items).toEqual({ potion: 1 })
  })
})

describe('the boarders lose (their captain falls)', () => {
  it('are lost: every rifleman who went over is gone, and the defenders keep who is still standing', () => {
    const casualties = runBoardingCommand(boarded(), knockOut('pirate-rifleman-1', 'pirate-deckhand-1'))
    const battle = runBoardingCommand(casualties, captainFalls('party'))
    expect(battle.boarding).toBeNull()
    expect(findShip(battle, 'p1')).toMatchObject({ riflemen: 0, side: 'player', captain })
    expect(findShip(battle, 'e1')).toMatchObject({ side: 'enemy', riflemen: 3, crew: 4 })
    expect(battle.events.at(0)).toMatchObject({ kind: 'boarding', outcome: 'repelled' })
  })
})

describe('a ship with nobody aboard to fight', () => {
  it('is taken at once when boarded: no fight on deck to wait for', () => {
    const pirate = makeTestShip({ id: 'e1', side: 'enemy', tile: { x: 6, y: 5 }, riflemen: 4 })
    const empty = makeTestShip({ id: 'p1', tile: { x: 5, y: 5 }, riflemen: 0, crew: 0 })
    const battle = boardShip(makeTestBattle([empty, pirate, makeTestShip({ id: 'p2', tile: { x: 0, y: 9 } })]), 'e1', 'p1')
    expect(battle.boarding).toBeNull()
    expect(findShip(battle, 'p1')?.side).toBe('enemy')
  })
})

describe('commands on deck', () => {
  it('change nothing without a boarding, once it is over, or when the command changes nothing', () => {
    const calm = makeTestBattle([boarder, prize])
    expect(runBoardingCommand(calm, captainFalls('enemy'))).toBe(calm)
    const battle = boarded()
    expect(runBoardingCommand(battle, (deck) => deck)).toBe(battle)
  })

  it('a deck command that doesn’t end the fight keeps the boarding going', () => {
    const battle = runBoardingCommand(boarded(), knockOut('pirate-deckhand-1'))
    expect(battle.boarding?.battle.units.find((unit) => unit.id === 'pirate-deckhand-1')?.hp).toBe(0)
  })
})
