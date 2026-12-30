import { describe, expect, it } from 'vitest'
import type { GameState } from '../../../core/gameState'
import { applyAction } from '../../../core/applyAction'
import { withNavalFightLetter, isNavalFightLetter } from '../../../mail/navalFightLetters'
import { emptyResources } from '../../../map/resources'
import { findShip, shipsOf, withoutShip, withResultChecked, withShip, type NavalBattle } from '../../../naval/navalBattle'
import { isWallCannon } from '../../../naval/shipKinds'
import type { FleetShip } from '../../../naval/fleets/fleetBattles'
import { finishNavalFight } from '../navalFightOutcome'
import type { NavalFight } from '../navalFights'
import { hours } from '../../port'
import { frozenTrip, newTradeTrip } from '../../tradeTrips'
import { gameWithPort, player, portShip } from '../../tests/testPort'
import { makeTestAdventurer } from '../../../heroes/tests/testAdventurer'
import { DEFAULT_CAPTAIN_KIND, defaultCaptainId } from '../../../battle/boarding/deckCrew'
import { distance } from '../../../battle/grid'

const pirates: FleetShip[] = [{ id: 'pirate-1', kind: 'skiff', crew: 3, riflemen: 6, name: 'Black Gull' }]
const cargo = { ...emptyResources(), copper: 900 }

/** A fight waiting in the port, with its letter in the Mail. */
const withWaitingFight = (game: GameState, fight: NavalFight): GameState => {
  const mail = withNavalFightLetter(game.mail, { fight: fight.id, fightKind: fight.kind, sentAt: fight.startedAt })
  return { ...game, mail, port: { ...game.port, fights: [...game.port.fights, fight] } }
}

/** A waiting fight of this kind with these pirates. */
const waitingFight = (kind: NavalFight['kind'], trip: string | null = null): NavalFight => {
  return { id: 'n1', kind, trip, pirates, seed: 42, startedAt: hours(1), battle: null, ships: [], wallCannons: 0 }
}

/** A game whose trade trip t1 (two ships) was stopped at sea an hour in, with its sea fight waiting. */
const gameWithStoppedTrip = (): GameState => {
  const trip = frozenTrip(newTradeTrip('t1', cargo, [portShip('s1'), portShip('s2', 'transport', 2, 6)], 0), hours(1))
  const game = gameWithPort({ trips: [trip], clock: hours(3), nextRaidAt: hours(1000) })
  return withWaitingFight(game, waitingFight('seaFight', 't1'))
}

/** A game with two ships in port, three wall cannons and a stockpile, with a raid waiting. */
const gameWithRaid = (): GameState => {
  // Both have a hero captain (a ship with none would defend with the default captain).
  const game = gameWithPort({ ships: [portShip('s1', 'escort', 6, 4, 'a2'), portShip('s2', 'escort', 6, 4, 'a3')], wallCannons: 3, stockpile: cargo, clock: hours(3), nextRaidAt: hours(1000) })
  return withWaitingFight(game, waitingFight('portRaid'))
}

/** Starts fight n1. */
const started = (game: GameState): GameState => {
  return applyAction(game, { type: 'startNavalFight', fight: 'n1', player })
}

/** The battle of fight n1. */
const battleOf = (game: GameState): NavalBattle => {
  return game.port.fights[0].battle!
}

/** The fight n1 with its battle changed by `change` and checked for a winner. */
const fightAfter = (game: GameState, change: (battle: NavalBattle) => NavalBattle): NavalFight => {
  return { ...game.port.fights[0], battle: withResultChecked(change(battleOf(game))) }
}

/** Every pirate ship sunk. */
const piratesSunk = (battle: NavalBattle) => shipsOf(battle, 'enemy').reduce((left, ship) => withoutShip(left, ship.id), battle)

describe('starting a naval fight', () => {
  it('sets up a sea fight with the stopped trip’s ships against the pirates', () => {
    const game = started(gameWithStoppedTrip())
    const battle = battleOf(game)
    expect(shipsOf(battle, 'player').map((ship) => ship.id)).toEqual(['s1', 's2'])
    expect(shipsOf(battle, 'enemy').map((ship) => ship.id)).toEqual(['pirate-1'])
    expect(game.port.fights[0].ships.map((ship) => ship.id)).toEqual(['s1', 's2'])
  })

  it('sets up a port raid with every ship in port and the wall cannons, and the ships go out to fight', () => {
    const game = started(gameWithRaid())
    const battle = battleOf(game)
    expect(battle.ships.filter(isWallCannon)).toHaveLength(3)
    expect(findShip(battle, 's1')).toBeDefined()
    expect(game.port.ships).toEqual([])
    expect(game.port.fights[0].wallCannons).toBe(3)
  })

  it('sends a ship with no hero out to defend the port too, with the default captain', () => {
    const base = gameWithRaid()
    const game = started({ ...base, port: { ...base.port, ships: [...base.port.ships, portShip('s3')] } })
    expect(findShip(battleOf(game), 's3')?.captain).toMatchObject({ id: defaultCaptainId('s3'), kind: DEFAULT_CAPTAIN_KIND })
    expect(game.port.ships).toEqual([])
  })

  it('the default captain is only knocked out: the ship comes home with no hero, ready for the next fight', () => {
    const base = gameWithRaid()
    const game = started({ ...base, port: { ...base.port, ships: [portShip('s3')] } })
    const after = finishNavalFight(game, fightAfter(game, piratesSunk), 'won')
    expect(after.port.ships.map((ship) => [ship.id, ship.captain])).toEqual([['s3', null]])
  })

  it('brings each ship’s hero captain along as their battle unit, and they’re still its captain after', () => {
    const base = gameWithStoppedTrip()
    const [trip] = base.port.trips
    const captained = { ...trip, ships: [{ ...trip.ships[0], captain: 'a2' }, trip.ships[1]] }
    const game = started({ ...base, adventurers: [makeTestAdventurer({ id: 'a2', name: 'Vela' })], port: { ...base.port, trips: [captained] } })
    expect(findShip(battleOf(game), 's1')?.captain).toMatchObject({ id: 'a2', name: 'Vela' })
    expect(findShip(battleOf(game), 's2')?.captain).toMatchObject({ kind: DEFAULT_CAPTAIN_KIND })
    const fight = fightAfter(game, piratesSunk)
    const after = finishNavalFight(game, fight, 'won')
    expect(after.port.trips[0].ships.map((ship) => ship.captain)).toEqual(['a2', null])
  })

  it('loses a raid at once when the port has no ships and no wall cannons left', () => {
    const base = gameWithRaid()
    const empty = { ...base, port: { ...base.port, ships: [], wallCannons: 0 } }
    const game = started(empty)
    expect(game.port.fights).toEqual([])
    expect(game.port.stockpile).toEqual(emptyResources())
    expect(game.port.fightResult).toMatchObject({ result: 'lost', kind: 'portRaid', resourcesLost: cargo, battle: null })
    expect(game.mail.letters.filter(isNavalFightLetter)).toEqual([])
  })

  it('is refused for an unknown fight, or while another naval battle is on', () => {
    const game = gameWithStoppedTrip()
    expect(applyAction(game, { type: 'startNavalFight', fight: 'n9', player })).toBe(game)
    const twoFights = withWaitingFight(started(game), { ...waitingFight('portRaid'), id: 'n2' })
    expect(applyAction(twoFights, { type: 'startNavalFight', fight: 'n2', player })).toBe(twoFights)
  })
})

describe('orders in a naval fight', () => {
  it('change its battle', () => {
    const game = started(gameWithStoppedTrip())
    const after = applyAction(game, { type: 'navalFightCommand', fight: 'n1', command: { kind: 'finishShip', shipId: 's1' }, player })
    expect(findShip(battleOf(after), 's1')?.done).toBe(true)
  })

  it('change nothing before the battle has started', () => {
    const game = gameWithStoppedTrip()
    expect(applyAction(game, { type: 'navalFightCommand', fight: 'n1', command: { kind: 'endTurn' }, player })).toBe(game)
  })

  it('end the fight once the battle is won or lost', () => {
    let game = started(gameWithStoppedTrip())
    // The player only ends turns (at sea, and on deck when pirates board); the pirates fight until one side is gone.
    for (let turn = 0; turn < 400 && game.port.fights.length > 0; turn++) {
      const boarding = game.port.fights[0].battle?.boarding
      game = boarding
        ? applyAction(game, { type: 'endTurn', boarding: 'n1', player })
        : applyAction(game, { type: 'navalFightCommand', fight: 'n1', command: { kind: 'endTurn' }, player })
    }
    expect(game.port.fights).toEqual([])
    expect(game.port.fightResult?.fight).toBe('n1')
  })
})

describe('the end of a sea fight', () => {
  it('won: the ships left sail on with the men left aboard, home later by the time they stood still', () => {
    const game = started(gameWithStoppedTrip())
    const fight = fightAfter(game, (battle) => withoutShip(piratesSunk(battle), 's2'))
    const s1 = findShip(fight.battle!, 's1')!
    const after = finishNavalFight({ ...game, port: { ...game.port, fights: [fight] } }, fight, 'won')
    const [trip] = after.port.trips
    expect(trip.frozenAt).toBeNull()
    expect(trip.ships).toEqual([{ id: 's1', kind: 'escort', crew: s1.crew, riflemen: s1.riflemen, name: 'Test s1', captain: null }])
    expect(trip.arrivesAt).toBe(hours(24) + hours(2))
    expect(after.port.fightResult).toMatchObject({ result: 'won', shipsLost: ['Test s2'], resourcesLost: emptyResources() })
    expect(after.mail.letters.filter(isNavalFightLetter)).toEqual([])
  })

  it('lost: the cargo and the trip are gone', () => {
    const game = started(gameWithStoppedTrip())
    const fight = fightAfter(game, (battle) => withoutShip(withoutShip(battle, 's1'), 's2'))
    const after = finishNavalFight(game, fight, 'lost')
    expect(after.port.trips).toEqual([])
    expect(after.port.ships).toEqual([])
    expect(after.port.fightResult).toMatchObject({ result: 'lost', resourcesLost: cargo, shipsLost: ['Test s1', 'Test s2'] })
  })

  it('won with only pirate ships left (taken by boarding): nothing carries the cargo home, so it’s lost', () => {
    const game = started(gameWithStoppedTrip())
    const fight = fightAfter(game, (battle) => {
      const taken = withShip(battle, { ...findShip(battle, 'pirate-1')!, side: 'player' })
      return withoutShip(withoutShip(taken, 's1'), 's2')
    })
    const after = finishNavalFight(game, fight, 'won')
    expect(after.port.trips).toEqual([])
    expect(after.port.fightResult?.resourcesLost).toEqual(cargo)
  })
})

describe('the end of a port raid', () => {
  it('won: the ships left are back in port, and knocked-out wall cannons are gone', () => {
    const game = started(gameWithRaid())
    const fight = fightAfter(game, (battle) => {
      const oneWallDown = withoutShip(battle, battle.ships.find(isWallCannon)!.id)
      return withoutShip(piratesSunk(oneWallDown), 's2')
    })
    const after = finishNavalFight(game, fight, 'won')
    expect(after.port.ships.map((ship) => ship.id)).toEqual(['s1'])
    expect(after.port.wallCannons).toBe(2)
    expect(after.port.stockpile).toEqual(cargo)
    expect(after.port.fightResult).toMatchObject({ result: 'won', wallCannonsLost: 1, shipsLost: ['Test s2'] })
  })

  it('lost: the pirates take the whole stockpile', () => {
    const game = started(gameWithRaid())
    const fight = fightAfter(game, (battle) => battle.ships.filter((ship) => ship.side === 'player').reduce((left, ship) => withoutShip(left, ship.id), battle))
    const after = finishNavalFight(game, fight, 'lost')
    expect(after.port.stockpile).toEqual(emptyResources())
    expect(after.port.wallCannons).toBe(0)
    expect(after.port.fightResult).toMatchObject({ result: 'lost', resourcesLost: cargo, wallCannonsLost: 3 })
  })

  it('leaves its result until the player dismisses it', () => {
    const game = started({ ...gameWithRaid(), port: { ...gameWithRaid().port, ships: [], wallCannons: 0 } })
    const dismissed = applyAction(game, { type: 'dismissNavalFightResult', player })
    expect(dismissed.port.fightResult).toBeNull()
  })
})

describe('boarding in a naval fight', () => {
  /** The stopped trip's fight, started, with s1 right beside the pirate ship. */
  const besideThePirates = (): GameState => {
    const game = started(gameWithStoppedTrip())
    const battle = battleOf(game)
    const pirate = findShip(battle, 'pirate-1')!
    const moved = withShip(battle, { ...findShip(battle, 's1')!, tile: { x: pirate.tile.x - 1, y: pirate.tile.y } })
    return { ...game, port: { ...game.port, fights: [{ ...game.port.fights[0], battle: moved }] } }
  }

  it('Board starts the fight on deck, and deck commands (named by the boarding) play it out', () => {
    const boarded = applyAction(besideThePirates(), { type: 'navalFightCommand', fight: 'n1', command: { kind: 'board', shipId: 's1', targetId: 'pirate-1' }, player })
    expect(battleOf(boarded).boarding).toMatchObject({ boarderId: 's1', targetId: 'pirate-1' })
    const deckTurn = applyAction(boarded, { type: 'endTurn', boarding: 'n1', player })
    expect(battleOf(deckTurn).boarding?.battle.turn).toBe(2)
  })

  it('a unit on deck can use a potion on the hurt ally beside them (useItem reaches the deck battle)', () => {
    const boarded = applyAction(besideThePirates(), { type: 'navalFightCommand', fight: 'n1', command: { kind: 'board', shipId: 's1', targetId: 'pirate-1' }, player })
    // Rifleman 1 gets a potion; hurt whoever of the player's people stands right beside them.
    const naval = battleOf(boarded)
    const deck = naval.boarding!.battle
    const giver = deck.units.find((unit) => unit.id === 'troop-rifleman-1')!
    const beside = deck.units.find((unit) => unit.side === 'party' && unit.id !== giver.id && distance(unit.tile, giver.tile) === 1)!
    const units = deck.units.map((unit) => (unit.id === beside.id ? { ...unit, hp: 1 } : unit.id === giver.id ? { ...unit, items: { potion: 1 } } : unit))
    const hurt = { ...naval, boarding: { ...naval.boarding!, battle: { ...deck, units } } }
    const game = { ...boarded, port: { ...boarded.port, fights: [{ ...boarded.port.fights[0], battle: hurt }] } }
    const after = applyAction(game, { type: 'useItem', boarding: 'n1', unit: giver.id, item: 'potion', target: beside.id, player })
    expect(battleOf(after).boarding!.battle.units.find((unit) => unit.id === beside.id)!.hp).toBeGreaterThan(1)
  })

  it('a deck command changes nothing when there’s no fight on deck', () => {
    const game = started(gameWithStoppedTrip())
    expect(applyAction(game, { type: 'endTurn', boarding: 'n1', player })).toBe(game)
  })
})
