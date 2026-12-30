import { describe, expect, it } from 'vitest'
import { MAX_SHIPS_PER_SIDE, SEA_START_COLUMNS, DEFAULT_SHIP_KIND } from '../../config/naval'
import { PIRATE_SHIP_KINDS, PLAYER_SHIP_KINDS, SHIP_KINDS } from '../../config/port'
import { sameTile } from '../../battle/grid'
import { createNavalBattle, defaultNavalSetup, planKind, planLimits, shipKindsFor, withShipCount, withShipPlan } from '../playground'

describe('the naval playground setup', () => {
  it('starts with two ships a side of the side’s default kind, each with a full crew and full riflemen (n)', () => {
    for (const side of ['player', 'enemy'] as const) {
      const kind = DEFAULT_SHIP_KIND[side]
      const plan = { kind, riflemen: SHIP_KINDS[kind].maxRiflemen, crew: SHIP_KINDS[kind].maxCrew }
      expect(defaultNavalSetup[side]).toEqual([plan, plan])
    }
  })

  it('gives a ship added to the fleet a full crew and full riflemen', () => {
    const added = withShipCount(defaultNavalSetup, 'enemy', 3).enemy[2]
    const kind = DEFAULT_SHIP_KIND.enemy
    expect(added).toEqual({ kind, riflemen: SHIP_KINDS[kind].maxRiflemen, crew: SHIP_KINDS[kind].maxCrew })
  })

  it('fills a ship to its new kind’s full crew and riflemen when its kind is changed', () => {
    const big = withShipPlan(defaultNavalSetup, 'player', 0, { ...defaultNavalSetup.player[0], kind: 'ship-of-the-line' }).player[0]
    expect(big).toEqual({ kind: 'ship-of-the-line', riflemen: SHIP_KINDS['ship-of-the-line'].maxRiflemen, crew: SHIP_KINDS['ship-of-the-line'].maxCrew })
    const small = withShipPlan(defaultNavalSetup, 'enemy', 0, { ...defaultNavalSetup.enemy[0], kind: 'skiff' }).enemy[0]
    expect(small).toEqual({ kind: 'skiff', riflemen: SHIP_KINDS.skiff.maxRiflemen, crew: SHIP_KINDS.skiff.maxCrew })
  })

  it(`adds and removes ships, from 1 to ${MAX_SHIPS_PER_SIDE} a side, keeping the ships already set`, () => {
    const transport = withShipPlan(defaultNavalSetup, 'player', 0, { ...defaultNavalSetup.player[0], kind: 'transport' })
    const changed = withShipPlan(transport, 'player', 0, { riflemen: 9, crew: 3, kind: 'transport' })
    const more = withShipCount(changed, 'player', 3)
    expect(more.player).toHaveLength(3)
    expect(more.player[0]).toEqual({ riflemen: 9, crew: 3, kind: 'transport' })
    expect(withShipCount(more, 'player', 0).player).toHaveLength(1)
    expect(withShipCount(more, 'player', 99).player).toHaveLength(MAX_SHIPS_PER_SIDE)
  })

  it('keeps riflemen and crew inside what the ship’s kind holds', () => {
    const skiff = SHIP_KINDS.skiff
    const skiffs = withShipPlan(defaultNavalSetup, 'enemy', 1, { ...defaultNavalSetup.enemy[1], kind: 'skiff' })
    const setup = withShipPlan(skiffs, 'enemy', 1, { kind: 'skiff', riflemen: 99, crew: -4 })
    expect(setup.enemy[1]).toEqual({ kind: 'skiff', riflemen: skiff.maxRiflemen, crew: 0 })
    expect(withShipPlan(skiffs, 'enemy', 1, { kind: 'skiff', riflemen: 2, crew: 99 }).enemy[1].crew).toBe(skiff.maxCrew)
  })
})

describe('ship kinds each side can pick', () => {
  it('gives your fleet your port’s ships and the enemy fleet the pirate ships', () => {
    expect(shipKindsFor('player')).toEqual(PLAYER_SHIP_KINDS)
    expect(shipKindsFor('enemy')).toEqual(PIRATE_SHIP_KINDS)
  })

  it('reads a missing kind, or one the side doesn’t sail, as the side’s default kind', () => {
    expect(planKind({ riflemen: 1, crew: 1 }, 'player')).toBe(DEFAULT_SHIP_KIND.player)
    expect(planKind({ riflemen: 1, crew: 1, kind: 'raider' }, 'player')).toBe(DEFAULT_SHIP_KIND.player)
    expect(planKind({ riflemen: 1, crew: 1, kind: 'raider' }, 'enemy')).toBe('raider')
    expect(withShipPlan(defaultNavalSetup, 'enemy', 0, { kind: 'transport', riflemen: 1, crew: 1 }).enemy[0].kind).toBe(DEFAULT_SHIP_KIND.enemy)
  })

  it('tells the form how many riflemen and crew a plan’s kind holds', () => {
    expect(planLimits({ kind: 'escort', riflemen: 0, crew: 0 }, 'player')).toEqual({ riflemen: SHIP_KINDS.escort.maxRiflemen, crew: SHIP_KINDS.escort.maxCrew })
  })
})

describe('starting a naval battle', () => {
  const setup = withShipCount(withShipPlan(defaultNavalSetup, 'player', 0, { riflemen: 4, crew: 5 }), 'enemy', 3)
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
    expect(players[0]).toMatchObject({ riflemen: 4, crew: 5 })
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
