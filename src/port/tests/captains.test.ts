import { describe, expect, it } from 'vitest'
import { applyAction } from '../../core/applyAction'
import type { GameState } from '../../core/gameState'
import { makeTestAdventurer } from '../../heroes/tests/testAdventurer'
import { emptyResources } from '../../map/resources'
import { isValidParty } from '../../quests/questStart'
import { DEFAULT_CAPTAIN_KIND, defaultCaptainId } from '../../battle/boarding/deckCrew'
import { canCaptain, captainCanSail, captainOf, captainQuestBlock, isAtSea, withCaptainUnits } from '../captains'
import { newTradeTrip } from '../tradeTrips'
import { gameWithPort, player, portShip, withBothBuildings } from './testPort'
import { withScoutingParty } from '../../quests/expeditions/scouting/tests/testScouting'

const vela = makeTestAdventurer({ id: 'a2', name: 'Vela' })
const oren = makeTestAdventurer({ id: 'a3', name: 'Oren' })
const you = makeTestAdventurer({ id: 'a1', name: 'You' })

/** A game with a Shipyard, two ships in port, and three heroes (a1 is your own character). */
const game = (): GameState => {
  const base = withBothBuildings(gameWithPort({ ships: [portShip('s1'), portShip('s2')] }))
  return { ...base, adventurers: [you, vela, oren], playerHeroId: 'a1' }
}

const assign = (state: GameState, ship: string, hero: string | null) => applyAction(state, { type: 'assignCaptain', ship, hero, player })

describe('assigning a captain', () => {
  it('makes a hero the captain of a ship in port, and takes them off again', () => {
    const captained = assign(game(), 's1', 'a2')
    expect(captained.port.ships[0].captain).toBe('a2')
    expect(captainOf(captained.port, 'a2')?.id).toBe('s1')
    expect(assign(captained, 's1', null).port.ships[0].captain).toBeNull()
  })

  it('refuses your own character (they go on every quest), an unknown hero, a ship not in port, or no Shipyard', () => {
    const state = game()
    expect(assign(state, 's1', 'a1')).toBe(state)
    expect(assign(state, 's1', 'nobody')).toBe(state)
    expect(assign(state, 's9', 'a2')).toBe(state)
    const noYard = { ...state, port: { ...state.port, buildings: { shipyard: false, merchantCorps: true } } }
    expect(assign(noYard, 's1', 'a2')).toBe(noYard)
  })

  it('refuses a hero who already captains another ship, or is away on a quest', () => {
    const one = assign(game(), 's1', 'a2')
    expect(assign(one, 's2', 'a2')).toBe(one)
    const questing = { ...game(), activeQuest: { party: ['a1', 'a3'] } } as unknown as GameState
    expect(canCaptain(questing, 'a3')).toBe(false)
    expect(assign(questing, 's1', 'a3')).toBe(questing)
  })

  it('refuses a hero away with a scouting party, or worn out from one (n)', () => {
    const scouting = withScoutingParty(game(), ['a3'])
    expect(canCaptain(scouting, 'a3')).toBe(false)
    expect(assign(scouting, 's1', 'a3')).toBe(scouting)
    expect(canCaptain(withScoutingParty(game(), ['a3'], 10_000), 'a3')).toBe(false)
  })
})

describe('heroes at sea', () => {
  it('a hero captaining a ship on a trade trip is at sea; one in port isn’t', () => {
    const state = game()
    const trip = newTradeTrip('t1', { ...emptyResources(), copper: 10 }, [{ ...portShip('s3'), captain: 'a3' }], 0)
    const sailing = { ...state, port: { ...state.port, ships: [{ ...portShip('s1'), captain: 'a2' }], trips: [trip] } }
    expect(isAtSea(sailing, 'a3')).toBe(true)
    expect(isAtSea(sailing, 'a2')).toBe(false)
    expect(canCaptain(sailing, 'a3')).toBe(false)
  })

  it('can’t go on a quest until the trip is back', () => {
    const state = game()
    const trip = newTradeTrip('t1', { ...emptyResources(), copper: 10 }, [{ ...portShip('s3'), captain: 'a3' }], 0)
    const sailing = { ...state, port: { ...state.port, trips: [trip] } }
    expect(isValidParty(state, ['a3'])).toBe(true)
    expect(isValidParty(sailing, ['a3'])).toBe(false)
  })
})

describe('captains and quests', () => {
  it('a captain in port can’t go on a quest; taken off the ship in the Shipyard, they can', () => {
    const captained = assign(game(), 's1', 'a2')
    expect(isValidParty(captained, ['a2'])).toBe(false)
    expect(isValidParty(captained, ['a3'])).toBe(true)
    expect(isValidParty(assign(captained, 's1', null), ['a2'])).toBe(true)
  })

  it('starting a quest with a captain in the party is refused', () => {
    const captained = { ...assign(game(), 's1', 'a2'), questOffers: [{ id: 'q1' }] } as unknown as GameState
    expect(applyAction(captained, { type: 'startQuest', offer: 'q1', party: ['a2'], player })).toBe(captained)
  })

  it('says why: "Captain of the" and the ship’s name, wherever the ship is; nothing for a hero who captains no ship', () => {
    const captained = assign(game(), 's1', 'a2')
    expect(captainQuestBlock(captained, 'a2')).toBe('Captain of the Test s1')
    expect(captainQuestBlock(captained, 'a3')).toBeNull()
    const trip = newTradeTrip('t1', { ...emptyResources(), copper: 10 }, [{ ...portShip('s3'), captain: 'a3' }], 0)
    const sailing = { ...captained, port: { ...captained.port, trips: [trip] } }
    expect(captainQuestBlock(sailing, 'a3')).toBe('Captain of the Test s3')
  })
})

describe('captains in battle', () => {
  it('each ship’s captain comes along as their hero’s battle unit, or the default captain when it has no hero (or the hero is gone)', () => {
    const state = game()
    const ships = withCaptainUnits(state, [{ ...portShip('s1'), captain: 'a2' }, portShip('s2'), { ...portShip('s3'), captain: 'gone' }])
    expect(ships[0].captainUnit).toMatchObject({ id: 'a2', name: 'Vela', side: 'party' })
    expect(ships[1].captainUnit).toMatchObject({ id: defaultCaptainId('s2'), kind: DEFAULT_CAPTAIN_KIND, side: 'party' })
    expect(ships[2].captainUnit).toMatchObject({ id: defaultCaptainId('s3'), kind: DEFAULT_CAPTAIN_KIND })
  })
})

describe('ships with no hero', () => {
  it('can sail with the default captain; a ship whose hero is away on a quest can’t', () => {
    const state = game()
    expect(captainCanSail(state, portShip('s1'))).toBe(true)
    expect(captainCanSail(state, { ...portShip('s1'), captain: 'a2' })).toBe(true)
    const questing = { ...state, activeQuest: { party: ['a1', 'a3'] } } as unknown as GameState
    expect(captainCanSail(questing, { ...portShip('s1'), captain: 'a3' })).toBe(false)
  })
})
