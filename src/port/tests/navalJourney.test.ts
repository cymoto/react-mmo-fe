/**
 * The whole naval side of the game, end to end, through applyAction only (n: "make sure all
 * the naval shit works too like w/ assigning a hero and stuff"): from a fresh game, build the
 * port, buy each kind of ship, hire men, assign hero captains, send a trade trip, meet pirates,
 * fight the sea battle and the fight on deck, and see what happens to the ships, the crew, the
 * cargo and the captains. Saving and loading in the middle is checked too.
 *
 * Where a test needs a certain moment in a battle (a ship beside a pirate, a captain down to 1 HP),
 * it changes the saved battle directly, then carries on with real actions.
 */
import { describe, expect, it } from 'vitest'
import { canAttack } from '../../battle/attacks/reach'
import type { Battle } from '../../battle/battleState'
import { PIRATE_CAPTAIN_ID } from '../../battle/boarding/boardingSetup'
import { everyTile, isBlocked, type Tile } from '../../battle/grid'
import type { BattleUnit } from '../../battle/units'
import type { Action } from '../../core/actions'
import { applyAction } from '../../core/applyAction'
import type { GameState } from '../../core/gameState'
import { readSave, writeSave } from '../../core/saving/saveFormat'
import { makeTestAdventurer } from '../../heroes/tests/testAdventurer'
import type { Adventurer } from '../../heroes/adventurers'
import { isNavalFightLetter } from '../../mail/navalFightLetters'
import { emptyResources } from '../../map/resources'
import { boardShip } from '../../naval/boarding/boarding'
import { findShip, shipsOf, withShip, withoutShip, type NavalBattle } from '../../naval/navalBattle'
import { DEFAULT_CAPTAIN_KIND } from '../../battle/boarding/deckCrew'
import { canCaptain, captainOf, isAtSea } from '../captains'
import { hours } from '../port'
import { gameWithPort, player } from './testPort'

const you = makeTestAdventurer({ id: 'a1', name: 'You' })
const vela = makeTestAdventurer({ id: 'a2', name: 'Vela' })
const oren = makeTestAdventurer({ id: 'a3', name: 'Oren' })

/** Rich cargo: pirates surely come at it, and a single escort can't beat them off by itself. */
const RICH_CARGO = { copper: 5_000_000 }

/** A fresh game (time 0) with lots of copper, your own character and two heroes. */
const freshGame = (): GameState => {
  return { ...gameWithPort(), adventurers: [you, vela, oren], playerHeroId: 'a1' }
}

/** Every action in turn, from the local player. */
const play = (state: GameState, ...actions: Record<string, unknown>[]): GameState => {
  return actions.reduce<GameState>((game, action) => applyAction(game, { player, ...action } as unknown as Action), state)
}

/** Time passes to `now` (a tick, like the open game's clock). */
const tickTo = (state: GameState, now: number): GameState => {
  return play(state, { type: 'tick', now })
}

/** A game with both port buildings, an escort ("Escort 1") built and crewed (6 sailors, 4 riflemen), at hour 4. */
const gameWithCrewedEscort = (): GameState => {
  const built = play(freshGame(), { type: 'buildPortBuilding', building: 'shipyard' }, { type: 'buildPortBuilding', building: 'merchantCorps' }, { type: 'orderShip', kind: 'escort', now: 0 })
  const done = tickTo(built, hours(4))
  return play(done, { type: 'hirePortCrew', role: 'sailor', count: 6 }, { type: 'hirePortCrew', role: 'rifleman', count: 4 }, { type: 'crewShip', ship: 's1', crew: 6, riflemen: 4 })
}

/** The escort captained by Vela, sent on a trade trip with rich cargo at hour 4. */
const gameWithTripAtSea = (): GameState => {
  const captained = play(gameWithCrewedEscort(), { type: 'assignCaptain', ship: 's1', hero: 'a2' })
  return play(captained, { type: 'startTradeTrip', cargo: RICH_CARGO, ships: ['s1'], now: hours(4) })
}

/** The trip stopped by pirates (the clock run on until a sea fight waits). */
const gameWithSeaFight = (): GameState => {
  let game = gameWithTripAtSea()
  for (let hour = 5; hour <= 28 && game.port.fights.length === 0; hour++) game = tickTo(game, hours(hour))
  return game
}

/** The game with one hero on the roster changed. */
const withHero = (game: GameState, id: string, change: Partial<Adventurer>): GameState => {
  return { ...game, adventurers: game.adventurers.map((hero) => (hero.id === id ? { ...hero, ...change } : hero)) }
}

/** The battle of the first naval fight. */
const battleOf = (game: GameState): NavalBattle => {
  return game.port.fights[0].battle!
}

/** The game with the first naval fight's battle changed. */
const withBattle = (game: GameState, change: (battle: NavalBattle) => NavalBattle): GameState => {
  const [fight, ...rest] = game.port.fights
  return { ...game, port: { ...game.port, fights: [{ ...fight, battle: change(fight.battle!) }, ...rest] } }
}

/** The sea fight started, with only one pirate ship left, right beside the escort. */
const besideOnePirate = (game: GameState): GameState => {
  const started = play(game, { type: 'startNavalFight', fight: game.port.fights[0].id })
  return withBattle(started, (battle) => {
    const [first, ...others] = shipsOf(battle, 'enemy')
    const alone = others.reduce((left, ship) => withoutShip(left, ship.id), battle)
    const escort = findShip(alone, 's1')!
    return withShip(alone, { ...first, tile: { x: escort.tile.x + 1, y: escort.tile.y } })
  })
}

/** The fight on deck of the first naval fight. */
const deckOf = (game: GameState): Battle => {
  return battleOf(game).boarding!.battle
}

/** The game with the fight on deck's units changed. */
const withDeckUnits = (game: GameState, change: (units: BattleUnit[]) => BattleUnit[]): GameState => {
  return withBattle(game, (battle) => ({ ...battle, boarding: { ...battle.boarding!, battle: { ...battle.boarding!.battle, units: change(battle.boarding!.battle.units) } } }))
}

/** A free deck tile from which the unit could shoot the target (the target moved there), or undefined. */
const tileInReachOf = (deck: Battle, shooter: BattleUnit, target: BattleUnit): Tile | undefined => {
  const taken = (tile: Tile) => deck.units.some((unit) => unit.id !== target.id && unit.tile.x === tile.x && unit.tile.y === tile.y)
  return everyTile(deck.map).find((tile) => !isBlocked(deck.map, tile) && !taken(tile) && canAttack(shooter, { ...target, tile }, deck.map))
}

/** The game saved and loaded again. */
const reloaded = (game: GameState): GameState => {
  return readSave(writeSave(game))!
}

describe('building the port and its ships', () => {
  it('needs the Shipyard to order ships, and builds each of the player’s kinds (never a pirate kind)', () => {
    const fresh = freshGame()
    expect(play(fresh, { type: 'orderShip', kind: 'escort', now: 0 })).toBe(fresh)
    const yard = play(fresh, { type: 'buildPortBuilding', building: 'shipyard' })
    expect(yard.port.buildings.shipyard).toBe(true)
    expect(play(yard, { type: 'buildPortBuilding', building: 'shipyard' })).toBe(yard)
    expect(play(yard, { type: 'orderShip', kind: 'skiff', now: 0 })).toBe(yard)
    const ordered = play(yard, { type: 'orderShip', kind: 'transport', now: 0 }, { type: 'orderShip', kind: 'escort', now: 0 }, { type: 'orderShip', kind: 'ship-of-the-line', now: 0 })
    expect(ordered.port.shipOrders.map((order) => order.doneAt)).toEqual([hours(2), hours(6), hours(14)])
    const halfway = tickTo(ordered, hours(6))
    expect(halfway.port.ships.map((ship) => ship.name)).toEqual(['Transport 1', 'Escort 2'])
    const done = tickTo(halfway, hours(14))
    expect(done.port.ships.map((ship) => [ship.kind, ship.crew, ship.riflemen, ship.captain])).toEqual([
      ['transport', 0, 0, null],
      ['escort', 0, 0, null],
      ['ship-of-the-line', 0, 0, null],
    ])
    expect(done.port.shipOrders).toEqual([])
  })

  it('hires sailors and riflemen, and puts them aboard up to the ship’s room', () => {
    const game = gameWithCrewedEscort()
    expect(game.port.ships[0]).toMatchObject({ crew: 6, riflemen: 4 })
    expect(game.port).toMatchObject({ sailors: 0, riflemen: 0 })
    // An escort has room for 6 sailors: more is refused, and so are men who aren't waiting in port.
    const more = play(game, { type: 'hirePortCrew', role: 'sailor', count: 3 })
    expect(play(more, { type: 'crewShip', ship: 's1', crew: 7, riflemen: 4 })).toBe(more)
    expect(play(game, { type: 'crewShip', ship: 's1', crew: 6, riflemen: 5 })).toBe(game)
    // Taking men off sends them back to wait in port.
    const off = play(game, { type: 'crewShip', ship: 's1', crew: 2, riflemen: 0 })
    expect(off.port).toMatchObject({ sailors: 4, riflemen: 4 })
  })
})

describe('captains', () => {
  it('a hero is assigned, taken off, and moved to another ship (only after being taken off the first)', () => {
    const two = tickTo(play(gameWithCrewedEscort(), { type: 'orderShip', kind: 'transport', now: hours(4) }), hours(6))
    const captained = play(two, { type: 'assignCaptain', ship: 's1', hero: 'a2' })
    expect(captainOf(captained.port, 'a2')?.id).toBe('s1')
    expect(play(captained, { type: 'assignCaptain', ship: 's2', hero: 'a2' })).toBe(captained)
    const moved = play(captained, { type: 'assignCaptain', ship: 's1', hero: null }, { type: 'assignCaptain', ship: 's2', hero: 'a2' })
    expect(moved.port.ships.map((ship) => ship.captain)).toEqual([null, 'a2'])
    expect(play(moved, { type: 'assignCaptain', ship: 's1', hero: 'a1' })).toBe(moved)
  })

  it('a captain can’t go on a quest until taken off the ship', () => {
    const captained = play(gameWithCrewedEscort(), { type: 'assignCaptain', ship: 's1', hero: 'a2' })
    expect(play(captained, { type: 'startQuest', offer: captained.questOffers[0].id, party: ['a2'] })).toBe(captained)
    const offShip = play(captained, { type: 'assignCaptain', ship: 's1', hero: null })
    expect(play(offShip, { type: 'startQuest', offer: offShip.questOffers[0].id, party: ['a2'] }).activeQuest).toBeTruthy()
  })

  it('a ship with no hero sails with the default captain, but not while its hero captain is away on a quest', () => {
    const game = gameWithCrewedEscort()
    expect(play(game, { type: 'startTradeTrip', cargo: RICH_CARGO, ships: ['s1'], now: hours(4) }).port.trips).toHaveLength(1)
    // A captain already on a quest from before captains were kept home (n: they keep going).
    const onQuest = play(game, { type: 'startQuest', offer: game.questOffers[0].id, party: ['a2'] })
    expect(onQuest.activeQuest).toBeTruthy()
    const questing = { ...onQuest, port: { ...onQuest.port, ships: [{ ...onQuest.port.ships[0], captain: 'a2' }] } }
    expect(play(questing, { type: 'startTradeTrip', cargo: RICH_CARGO, ships: ['s1'], now: hours(4) })).toBe(questing)
    // A hero on a quest can't be made a captain either.
    expect(canCaptain(questing, 'a2')).toBe(false)
    expect(play(questing, { type: 'assignCaptain', ship: 's1', hero: null }, { type: 'assignCaptain', ship: 's1', hero: 'a2' }).port.ships[0].captain).toBeNull()
  })

  it('a hero let go from the inn leaves their ship in port with no captain', () => {
    const captained = play(gameWithCrewedEscort(), { type: 'assignCaptain', ship: 's1', hero: 'a2' })
    const dismissed = play(captained, { type: 'dismissAdventurer', adventurer: 'a2' })
    expect(dismissed.adventurers.map((hero) => hero.id)).toEqual(['a1', 'a3'])
    expect(dismissed.port.ships[0].captain).toBeNull()
  })
})

describe('a trade trip', () => {
  it('takes the cargo and the ship, and keeps its captain at sea (no quest, can’t be let go)', () => {
    const game = gameWithTripAtSea()
    expect(game.port.ships).toEqual([])
    expect(game.port.trips[0].ships[0]).toMatchObject({ id: 's1', captain: 'a2', crew: 6, riflemen: 4 })
    expect(isAtSea(game, 'a2')).toBe(true)
    expect(play(game, { type: 'dismissAdventurer', adventurer: 'a2' })).toBe(game)
    expect(play(game, { type: 'startQuest', offer: game.questOffers[0].id, party: ['a2'] })).toBe(game)
  })

  it('saves and loads mid-trip, and carries on the same', () => {
    const game = gameWithTripAtSea()
    const loaded = reloaded(game)
    expect(loaded.port).toEqual(game.port)
    expect(tickTo(loaded, hours(12)).port).toEqual(tickTo(game, hours(12)).port)
  })

  it('pirates stop it at sea: the trip is frozen and a letter waits in the Mail', () => {
    const game = gameWithSeaFight()
    const [fight] = game.port.fights
    expect(fight).toMatchObject({ kind: 'seaFight', trip: 't1', battle: null })
    expect(game.port.trips[0].frozenAt).not.toBeNull()
    expect(game.mail.letters.filter(isNavalFightLetter).map((letter) => letter.fight)).toEqual([fight.id])
  })
})

describe('a trade trip coming home', () => {
  it('brings its ship and captain back to port, and its cargo grown into the stockpile, which goes home to the kingdom', () => {
    const captained = play(gameWithCrewedEscort(), { type: 'assignCaptain', ship: 's1', hero: 'a2' })
    // Cargo this small is worth nothing to pirates (challenge rating 0), so none come.
    const sent = play(captained, { type: 'startTradeTrip', cargo: { copper: 1_000 }, ships: ['s1'], now: hours(4) })
    const home = tickTo(sent, hours(4 + 24))
    expect(home.port.trips).toEqual([])
    expect(home.port.ships.map((ship) => [ship.id, ship.captain, ship.crew, ship.riflemen])).toEqual([['s1', 'a2', 6, 4]])
    expect(home.port.stockpile.copper).toBe(1_100)
    expect(isAtSea(home, 'a2')).toBe(false)
    const before = home.copper
    const shipped = play(home, { type: 'shipStockpileHome' })
    expect(shipped.port.stockpile).toEqual(emptyResources())
    expect(shipped.copper - before).toBe(1_100n)
  })
})

describe('the sea battle and the fight on deck', () => {
  it('starts with the trip’s ship and its hero captain, and saves mid-battle', () => {
    const game = play(gameWithSeaFight(), { type: 'startNavalFight', fight: 'n1' })
    expect(findShip(battleOf(game), 's1')?.captain).toMatchObject({ id: 'a2', name: 'Vela' })
    expect(reloaded(game).port).toEqual(game.port)
  })

  it('boarding puts the captain (with their hero’s potions) and riflemen on deck; a potion heals and leaves the hero’s bag; deck saves mid-fight', () => {
    const velaHasPotions = withHero(gameWithSeaFight(), 'a2', { items: { potion: 2 } })
    const beside = besideOnePirate(velaHasPotions)
    const pirateId = shipsOf(battleOf(beside), 'enemy')[0].id
    const boarded = play(beside, { type: 'navalFightCommand', fight: 'n1', command: { kind: 'board', shipId: 's1', targetId: pirateId } })
    const deck = deckOf(boarded)
    expect(deck.units.find((unit) => unit.id === 'a2')).toMatchObject({ captain: true, side: 'party', items: { potion: 2 } })
    expect(deck.units.filter((unit) => unit.kind === 'navy_rifleman')).toHaveLength(4)
    expect(deck.units.filter((unit) => unit.kind === 'navy_rifleman').every((unit) => unit.items === undefined)).toBe(true)
    const hurt = withDeckUnits(boarded, (units) => units.map((unit) => (unit.id === 'a2' ? { ...unit, hp: 1 } : unit)))
    const healed = play(hurt, { type: 'useItem', boarding: 'n1', unit: 'a2', item: 'potion', target: 'a2' })
    expect(deckOf(healed).units.find((unit) => unit.id === 'a2')).toMatchObject({ hp: 6, items: { potion: 1 } })
    expect(healed.adventurers.find((hero) => hero.id === 'a2')!.items).toEqual({ potion: 1 })
    expect(reloaded(healed).port).toEqual(healed.port)
  })

  it('won by taking the last pirate ship: the trip sails on with its captain (and meets pirates again later)', () => {
    const beside = besideOnePirate(gameWithSeaFight())
    const pirateId = shipsOf(battleOf(beside), 'enemy')[0].id
    const boarded = play(beside, { type: 'navalFightCommand', fight: 'n1', command: { kind: 'board', shipId: 's1', targetId: pirateId } })
    // The pirate captain down to 1 HP, standing where a rifleman can shoot them.
    const deck = deckOf(boarded)
    const shooter = deck.units.find((unit) => unit.id === 'troop-rifleman-1')!
    const captain = deck.units.find((unit) => unit.id === PIRATE_CAPTAIN_ID)!
    const tile = tileInReachOf(deck, shooter, captain)!
    const weak = withDeckUnits(boarded, (units) => units.map((unit) => (unit.id === PIRATE_CAPTAIN_ID ? { ...unit, hp: 1, tile } : unit)))
    const won = play(weak, { type: 'attackUnit', boarding: 'n1', unit: 'troop-rifleman-1', target: PIRATE_CAPTAIN_ID })
    expect(won.port.fights).toEqual([])
    expect(won.port.fightResult).toMatchObject({ result: 'won', kind: 'seaFight', shipsLost: [] })
    expect(won.mail.letters.filter(isNavalFightLetter)).toEqual([])
    const [trip] = won.port.trips
    expect(trip.frozenAt).toBeNull()
    // Only the port's own ship carries on (the taken pirate ship doesn't join the port).
    expect(trip.ships.map((ship) => [ship.id, ship.captain])).toEqual([['s1', 'a2']])
    expect(isAtSea(won, 'a2')).toBe(true)
    // Such rich cargo brings pirates again at the next hour's check: a new fight and letter.
    const again = tickTo(play(won, { type: 'dismissNavalFightResult' }), trip.nextFightAt)
    expect(again.port.fights.map((fight) => [fight.id, fight.kind])).toEqual([['n2', 'seaFight']])
    expect(again.mail.letters.filter(isNavalFightLetter)).toHaveLength(1)
  })

  it('a hero captain who falls on deck is only knocked out: the boarders are lost, the hero stays captain', () => {
    const beside = besideOnePirate(gameWithSeaFight())
    const pirateId = shipsOf(battleOf(beside), 'enemy')[0].id
    const boarded = play(beside, { type: 'navalFightCommand', fight: 'n1', command: { kind: 'board', shipId: 's1', targetId: pirateId } })
    // Vela down to 1 HP, right where the Pirate Captain can reach her; the pirates take their turn until she falls.
    let game = withDeckUnits(boarded, (units) => units.map((unit) => (unit.id === 'a2' ? { ...unit, hp: 1 } : unit)))
    for (let turn = 0; turn < 30 && battleOf(game)?.boarding; turn++) game = play(game, { type: 'endTurn', boarding: 'n1' })
    const battle = battleOf(game)
    expect(battle.boarding).toBeNull()
    const escort = findShip(battle, 's1')!
    expect(escort.side).toBe('player')
    expect(escort.riflemen).toBe(0)
    expect(escort.captain).toMatchObject({ id: 'a2', hp: escort.captain!.maxHp })
    expect(game.adventurers.map((hero) => hero.id)).toContain('a2')
  })

  it('lost when pirates take the last ship: the cargo and the ship are gone, and its captain is free again', () => {
    const started = besideOnePirate(gameWithSeaFight())
    const pirateId = shipsOf(battleOf(started), 'enemy')[0].id
    // The pirates board the escort (as their AI would), with nobody aboard but Vela, down to 1 HP.
    const lonely = withBattle(started, (battle) => withShip(battle, { ...findShip(battle, 's1')!, crew: 0, riflemen: 0 }))
    const boarded = withBattle(lonely, (battle) => boardShip(battle, pirateId, 's1'))
    let game = withDeckUnits(boarded, (units) => units.map((unit) => (unit.id === 'a2' ? { ...unit, hp: 1 } : unit)))
    for (let turn = 0; turn < 30 && game.port.fights.length > 0; turn++) game = play(game, { type: 'endTurn', boarding: 'n1' })
    expect(game.port.fights).toEqual([])
    expect(game.port.fightResult).toMatchObject({ result: 'lost', shipsLost: ['Escort 1'], resourcesLost: { ...emptyResources(), ...RICH_CARGO } })
    expect(game.port.trips).toEqual([])
    expect(game.port.ships).toEqual([])
    expect(captainOf(game.port, 'a2')).toBeUndefined()
    expect(canCaptain(game, 'a2')).toBe(true)
  })
})

describe('a pirate raid on the port', () => {
  /** A game with Vela captaining the escort in port, a stockpile, and a raid waiting (stockpile rich enough to bring one). */
  const gameWithRaid = (): GameState => {
    const captained = play(gameWithCrewedEscort(), { type: 'assignCaptain', ship: 's1', hero: 'a2' })
    let game: GameState = { ...captained, port: { ...captained.port, stockpile: { ...emptyResources(), copper: 5_000_000 }, nextRaidAt: hours(5) } }
    for (let hour = 5; hour <= 48 && game.port.fights.length === 0; hour++) game = tickTo(game, hours(hour))
    return game
  }

  it('sends a letter, and every ship goes out to fight it, each with their hero or the default captain', () => {
    const raid = gameWithRaid()
    expect(raid.port.fights[0]).toMatchObject({ kind: 'portRaid' })
    expect(raid.mail.letters.filter(isNavalFightLetter)).toHaveLength(1)
    const withSpare = tickTo(play(raid, { type: 'orderShip', kind: 'transport', now: raid.port.clock }), raid.port.clock + hours(2))
    const fighting = play(withSpare, { type: 'startNavalFight', fight: raid.port.fights[0].id })
    expect(findShip(battleOf(fighting), 's1')?.captain).toMatchObject({ id: 'a2' })
    expect(findShip(battleOf(fighting), 's2')?.captain).toMatchObject({ kind: DEFAULT_CAPTAIN_KIND })
    expect(fighting.port.ships).toEqual([])
  })

  it('keeps a captain out fighting the raid from being let go or going on a quest', () => {
    const raid = gameWithRaid()
    const fighting = play(raid, { type: 'startNavalFight', fight: raid.port.fights[0].id })
    expect(play(fighting, { type: 'dismissAdventurer', adventurer: 'a2' })).toBe(fighting)
    expect(play(fighting, { type: 'startQuest', offer: fighting.questOffers[0].id, party: ['a2'] })).toBe(fighting)
    expect(canCaptain(fighting, 'a2')).toBe(false)
  })
})

