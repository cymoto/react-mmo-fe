import { describe, expect, it } from 'vitest'
import { DEFAULT_CREW, DEFAULT_RIFLEMEN, MAX_CREW, MAX_RIFLEMEN, MAX_SHIPS_PER_SIDE, SEA_START_COLUMNS, DEFAULT_SHIP_KIND } from '../../config/naval'
import { SHIP_KINDS } from '../../config/port'
import { sameTile } from '../../battle/grid'
import { createNavalBattle, defaultNavalSetup, withShipCount, withShipPlan } from '../setup'

describe('the naval playground setup', () => {
  it('starts with two ships a side, with the usual riflemen and crew', () => {
    expect(defaultNavalSetup.player).toEqual([
      { riflemen: DEFAULT_RIFLEMEN, crew: DEFAULT_CREW },
      { riflemen: DEFAULT_RIFLEMEN, crew: DEFAULT_CREW },
    ])
    expect(defaultNavalSetup.enemy).toHaveLength(2)
  })

  it(`adds and removes ships, from 1 to ${MAX_SHIPS_PER_SIDE} a side, keeping the ships already set`, () => {
    const changed = withShipPlan(defaultNavalSetup, 'player', 0, { riflemen: 9, crew: 3 })
    const more = withShipCount(changed, 'player', 3)
    expect(more.player).toHaveLength(3)
    expect(more.player[0]).toEqual({ riflemen: 9, crew: 3 })
    expect(withShipCount(more, 'player', 0).player).toHaveLength(1)
    expect(withShipCount(more, 'player', 99).player).toHaveLength(MAX_SHIPS_PER_SIDE)
  })

  it('keeps riflemen and crew inside the limits', () => {
    const setup = withShipPlan(defaultNavalSetup, 'enemy', 1, { riflemen: 99, crew: -4 })
    expect(setup.enemy[1]).toEqual({ riflemen: MAX_RIFLEMEN, crew: 0 })
    expect(withShipPlan(defaultNavalSetup, 'enemy', 1, { riflemen: 2, crew: 99 }).enemy[1].crew).toBe(MAX_CREW)
  })
})

describe('starting a naval battle', () => {
  const setup = withShipCount(withShipPlan(defaultNavalSetup, 'player', 0, { riflemen: 7, crew: 5 }), 'enemy', 3)
  const battle = createNavalBattle(setup, 42)

  it('puts the player ships on the left facing right, and the enemies on the right facing left', () => {
    const players = battle.ships.filter((ship) => ship.side === 'player')
    const enemies = battle.ships.filter((ship) => ship.side === 'enemy')
    expect(players).toHaveLength(2)
    expect(enemies).toHaveLength(3)
    for (const ship of players) expect(ship).toMatchObject({ facing: 'right', kind: DEFAULT_SHIP_KIND.player, hull: SHIP_KINDS[DEFAULT_SHIP_KIND.player].hull })
    for (const ship of enemies) expect(ship).toMatchObject({ facing: 'left', kind: DEFAULT_SHIP_KIND.enemy })
    expect(Math.max(...players.map((ship) => ship.tile.x))).toBeLessThan(SEA_START_COLUMNS)
    expect(Math.min(...enemies.map((ship) => ship.tile.x))).toBeGreaterThanOrEqual(battle.sea.cols - SEA_START_COLUMNS)
    expect(players[0]).toMatchObject({ riflemen: 7, crew: 5 })
  })

  it('keeps rocks out of the starting columns', () => {
    for (const rock of battle.sea.rocks) {
      expect(rock.x).toBeGreaterThanOrEqual(SEA_START_COLUMNS)
      expect(rock.x).toBeLessThan(battle.sea.cols - SEA_START_COLUMNS)
      expect(battle.ships.some((ship) => sameTile(ship.tile, rock))).toBe(false)
    }
  })

  it('is the same battle for the same seed', () => {
    expect(createNavalBattle(setup, 42)).toEqual(battle)
    expect(battle.turn).toBe(1)
    expect(battle.result).toBeNull()
  })
})

describe('ship kinds in the playground', () => {
  it('makes a ship of the kind its plan names', () => {
    const setup = { player: [{ riflemen: 2, crew: 9, kind: 'ship-of-the-line' as const }], enemy: [{ riflemen: 2, crew: 4, kind: 'raider' as const }] }
    const battle = createNavalBattle(setup, 1)
    expect(battle.ships.map((ship) => ship.kind)).toEqual(['ship-of-the-line', 'raider'])
  })
})

describe('captains in the playground', () => {
  it('gives each of the player’s ships a stand-in captain (there are no heroes there), and the enemy none of its own', () => {
    const battle = createNavalBattle(defaultNavalSetup, 3)
    for (const ship of battle.ships.filter((one) => one.side === 'player')) expect(ship.captain).toMatchObject({ id: `captain-${ship.id}`, name: 'Captain' })
    for (const ship of battle.ships.filter((one) => one.side === 'enemy')) expect(ship.captain).toBeUndefined()
  })
})
