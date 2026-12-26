import { describe, expect, it } from 'vitest'
import { CART_HP, CART_RING_CENTRE, DOOR_HP, GATE_ROWS, MAX_ENEMIES, RAID_ENEMY_SCALE, WALL_COLUMN } from '../../../config/fights'
import { AMBUSH_MAP_COLS, AMBUSH_MAP_ROWS, VILLAGE_MAP_ROWS } from '../../../config/fights'
import { noTroops, type TroopCounts } from '../../../config/troops'
import { SeededDice } from '../../../core/random'
import { livingUnits, moveTargets, type Battle } from '../../battleState'
import { fightChallengeRating, fightEnemyCount } from '../fightLineup'
import { cartId, createAmbushBattle, createDefenseBattle, survivingTroops, type FightSetup } from '../fightSetups'
import { distance, isBlocked, isRampart, sameTile, tileKey } from '../../grid'
import { isCart, isDoor, isStructure } from '../../board/structures'
import { troopKindOf } from '../troops'
import { answerParry, endTurn, waitUnit } from '../../turns/playerTurn'
import type { BattleUnit } from '../../units'

const troops = (counts: Partial<TroopCounts>): TroopCounts => ({ ...noTroops(), ...counts })
const setup = (overrides: Partial<FightSetup> = {}): FightSetup => ({
  troops: troops({ rifleman: 2, guard: 2, mortarman: 1, priest: 1 }),
  garrisonLevel: 1,
  strength: 1,
  dice: new SeededDice(7),
  ...overrides,
})

const troopUnits = (battle: Battle) => battle.units.filter((unit) => troopKindOf(unit.id) !== null)
const enemies = (battle: Battle) => livingUnits(battle, 'enemy')
const isEdge = (unit: BattleUnit) => unit.tile.x === 0 || unit.tile.y === 0 || unit.tile.x === AMBUSH_MAP_COLS - 1 || unit.tile.y === AMBUSH_MAP_ROWS - 1
const tilesOf = (battle: Battle) => battle.units.map((unit) => tileKey(unit.tile))

describe('how strength turns into enemies', () => {
  it('strength 1 brings 3 enemies at CR 1', () => {
    expect(fightEnemyCount(1)).toBe(3)
    expect(fightChallengeRating(1)).toBe(1)
  })

  it('more strength brings more enemies, up to a limit, and tougher ones', () => {
    expect(fightEnemyCount(4)).toBe(6)
    expect(fightEnemyCount(100)).toBe(MAX_ENEMIES)
    expect(fightChallengeRating(3)).toBe(2)
    expect(fightChallengeRating(5.5)).toBe(3)
  })

  it('anything below 1 (or not a number) counts as strength 1', () => {
    expect(fightEnemyCount(0)).toBe(3)
    expect(fightChallengeRating(Number.NaN)).toBe(1)
  })

  it('a stronger fight has more and tougher enemies on the map', () => {
    const weak = createAmbushBattle(setup({ strength: 1 }))
    const strong = createAmbushBattle(setup({ strength: 5 }))
    expect(enemies(strong).length).toBeGreaterThan(enemies(weak).length)
    expect(enemies(strong)[0].maxHp).toBeGreaterThan(enemies(weak)[0].maxHp)
  })
})

describe('createAmbushBattle', () => {
  const battle = createAmbushBattle(setup())

  it('is a 15 x 8 battle on your turn, with plenty of supplies', () => {
    expect(battle).toMatchObject({ result: 'fighting', turn: 1, parry: null })
    expect(battle.map).toMatchObject({ cols: AMBUSH_MAP_COLS, rows: AMBUSH_MAP_ROWS })
    expect(battle.supplies.gunpowder).toBeGreaterThan(100)
  })

  it('has 7 carts of CART_HP in a ring round the middle square, open at the top', () => {
    const carts = battle.units.filter(isCart)
    expect(carts.map((cart) => cart.id)).toEqual([1, 2, 3, 4, 5, 6, 7].map(cartId))
    for (const cart of carts) {
      expect(cart.hp).toBe(CART_HP)
      expect(Math.max(Math.abs(cart.tile.x - CART_RING_CENTRE.x), Math.abs(cart.tile.y - CART_RING_CENTRE.y))).toBe(1)
    }
    const gap = { x: CART_RING_CENTRE.x, y: CART_RING_CENTRE.y - 1 }
    expect(carts.some((cart) => sameTile(cart.tile, gap))).toBe(false)
    // Their names tell them apart in the log.
    expect(carts[0].name).toBe('Convoy cart 1')
  })

  it('has every troop sent, with troop ids, just outside the ring and never on the edge', () => {
    expect(troopUnits(battle).map((unit) => unit.id).sort()).toEqual(
      ['troop-guard-1', 'troop-guard-2', 'troop-mortarman-1', 'troop-priest-1', 'troop-rifleman-1', 'troop-rifleman-2'],
    )
    for (const troop of troopUnits(battle)) {
      expect(isEdge(troop)).toBe(false)
      // Outside the ring's 3 x 3 block (2 or more steps from the middle, counting corners as 1)...
      expect(Math.max(Math.abs(troop.tile.x - CART_RING_CENTRE.x), Math.abs(troop.tile.y - CART_RING_CENTRE.y))).toBeGreaterThanOrEqual(2)
      // ...but close to it.
      expect(distance(troop.tile, CART_RING_CENTRE)).toBeLessThanOrEqual(3)
    }
  })

  it('guards stand right beside a cart', () => {
    const carts = battle.units.filter(isCart)
    for (const guard of troopUnits(battle).filter((unit) => unit.kind === 'guard')) {
      expect(carts.some((cart) => distance(guard.tile, cart.tile) === 1)).toBe(true)
    }
  })

  it('the only way into the middle of the ring is through the gap at the top', () => {
    const troop = troopUnits(battle)[0]
    const path = moveTargets(battle, troop, 30).get(tileKey(CART_RING_CENTRE))!
    expect(path).toBeDefined()
    // The step before the middle square is the gap, straight above it.
    expect(path[path.length - 2]).toEqual({ x: CART_RING_CENTRE.x, y: CART_RING_CENTRE.y - 1 })
  })

  it('carts block walking: no troop can step onto one', () => {
    const carts = battle.units.filter(isCart)
    for (const troop of troopUnits(battle)) {
      const ends = [...moveTargets(battle, troop).keys()]
      for (const cart of carts) expect(ends).not.toContain(tileKey(cart.tile))
    }
  })

  it('has its enemies all round the edges, spread out', () => {
    const edgeEnemies = enemies(battle)
    expect(edgeEnemies).toHaveLength(fightEnemyCount(1))
    for (const enemy of edgeEnemies) expect(isEdge(enemy)).toBe(true)
    // Not all on one side: some on the left half and some on the right.
    expect(edgeEnemies.some((enemy) => enemy.tile.x < AMBUSH_MAP_COLS / 2)).toBe(true)
    expect(edgeEnemies.some((enemy) => enemy.tile.x >= AMBUSH_MAP_COLS / 2)).toBe(true)
  })

  it('never puts two units on one tile, or anyone on blocked ground', () => {
    const keys = tilesOf(battle)
    expect(new Set(keys).size).toBe(keys.length)
    for (const unit of battle.units) expect(isBlocked(battle.map, unit.tile)).toBe(false)
  })

  it('the same dice always give the same battle', () => {
    expect(createAmbushBattle(setup({ dice: new SeededDice(7) }))).toEqual(createAmbushBattle(setup({ dice: new SeededDice(7) })))
  })

  it('makes troops stronger with the garrison level', () => {
    const level3 = createAmbushBattle(setup({ garrisonLevel: 3 }))
    const guard1 = battle.units.find((unit) => unit.id === 'troop-guard-1')!
    const guard3 = level3.units.find((unit) => unit.id === 'troop-guard-1')!
    expect(guard3.maxHp).toBeGreaterThan(guard1.maxHp)
  })

  it('with no troops at all, the ambush is lost straight away', () => {
    expect(createAmbushBattle(setup({ troops: noTroops() })).result).toBe('lost')
  })

  it('the turn moves on once every troop has acted (the cart never holds it up)', () => {
    const one = createAmbushBattle(setup({ troops: troops({ guard: 1 }) }))
    const after = waitUnit(one, 'troop-guard-1', new SeededDice(1))
    expect(after.turn).toBe(2)
  })
})

describe('createDefenseBattle', () => {
  const battle = createDefenseBattle(setup())
  const doors = battle.units.filter(isDoor)

  it('is a 15 x 8 map: twice the old 10 x 6 village map (n asked for 2x the tiles)', () => {
    expect(battle.map.cols * battle.map.rows).toBe(2 * 10 * 6)
    expect({ cols: battle.map.cols, rows: battle.map.rows }).toEqual({ cols: 15, rows: 8 })
  })

  it('brings 1.5x the enemies of an ambush of the same strength, rounded up (n asked)', () => {
    for (const strength of [1, 2, 4, 100]) {
      const raiders = enemies(createDefenseBattle(setup({ strength })))
      expect(raiders).toHaveLength(Math.ceil(fightEnemyCount(strength) * RAID_ENEMY_SCALE))
    }
  })

  it('keeps the gate in the middle of the wall', () => {
    expect(GATE_ROWS).toEqual([3, 4])
  })

  it('walls off the left with a wall column, except for a 2 tile gate in the middle', () => {
    for (let y = 0; y < VILLAGE_MAP_ROWS; y++) {
      expect(isRampart(battle.map, { x: WALL_COLUMN, y })).toBe(!GATE_ROWS.includes(y))
    }
    expect(battle.map.walls).toEqual([])
  })

  it('has a 10 HP door on each gate tile', () => {
    expect(doors.map((door) => door.tile)).toEqual(GATE_ROWS.map((y) => ({ x: WALL_COLUMN, y })))
    for (const door of doors) expect(door.hp).toBe(DOOR_HP)
  })

  it('has the troops inside the wall and the enemies outside on the right', () => {
    for (const troop of troopUnits(battle)) expect(troop.tile.x).toBeLessThan(WALL_COLUMN)
    for (const enemy of enemies(battle)) expect(enemy.tile.x).toBeGreaterThan(WALL_COLUMN + 2)
  })

  it('puts the guards at the front (by the gate) and the mortarmen at the back', () => {
    for (const guard of troopUnits(battle).filter((unit) => unit.kind === 'guard')) expect(guard.tile.x).toBe(WALL_COLUMN - 1)
    for (const mortarman of troopUnits(battle).filter((unit) => unit.kind === 'mortarman')) expect(mortarman.tile.x).toBe(0)
  })

  it('puts pirates at the front by the gate too, like the guards', () => {
    const withPirates = createDefenseBattle(setup({ troops: troops({ pirate: 2, rifleman: 1 }) }))
    const pirates = troopUnits(withPirates).filter((unit) => unit.kind === 'pirate')
    expect(pirates).toHaveLength(2)
    for (const pirate of pirates) expect(pirate.tile.x).toBe(WALL_COLUMN - 1)
  })

  it("troops can't walk out while the doors stand", () => {
    const guard = battle.units.find((unit) => unit.id === 'troop-guard-1')!
    for (const key of moveTargets(battle, guard).keys()) expect(Number(key.split(',')[0])).toBeLessThan(WALL_COLUMN)
  })

  it('never puts two units on one tile', () => {
    const keys = tilesOf(battle)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('the doors and cart are the only structures', () => {
    expect(battle.units.filter(isStructure).every((unit) => isDoor(unit))).toBe(true)
  })
})

describe('more troops than fit on the map', () => {
  it('the ones that do not fit stay back and still count as standing afterwards', () => {
    const many = troops({ rifleman: 30, guard: 10 })
    const battle = createDefenseBattle(setup({ troops: many }))
    const placed = troopUnits(battle).length
    expect(placed).toBeLessThan(40)
    expect(survivingTroops(battle)).toEqual(many)
    // Placed ones are all on free, walkable tiles inside the wall.
    for (const troop of troopUnits(battle)) {
      expect(troop.tile.x).toBeLessThan(WALL_COLUMN)
      expect(battle.units.filter((unit) => sameTile(unit.tile, troop.tile))).toHaveLength(1)
    }
  })
})

describe('survivingTroops', () => {
  it('counts the troops still standing, by kind', () => {
    const battle = createAmbushBattle(setup())
    const hurt = {
      ...battle,
      units: battle.units.map((unit) => (unit.id === 'troop-rifleman-2' || unit.id === 'troop-priest-1' ? { ...unit, hp: 0 } : unit)),
    }
    expect(survivingTroops(hurt)).toEqual(troops({ rifleman: 1, guard: 2, mortarman: 1, priest: 0 }))
  })

  it('counts nothing that is not a troop', () => {
    const battle = createDefenseBattle(setup({ troops: noTroops() }))
    expect(survivingTroops(battle)).toEqual(noTroops())
  })
})

describe('playing a fight through, with troops that only wait', () => {
  /** Ends turns (and fails every parry) until the battle is over or `turns` turns have passed. */
  function playOut(start: Battle, turns: number): Battle[] {
    const dice = new SeededDice(3)
    const seen = [start]
    let battle = start
    for (let step = 0; step < turns * 4 && battle.result === 'fighting'; step++) {
      battle = battle.parry ? answerParry(battle, [], dice) : endTurn(battle, dice)
      seen.push(battle)
    }
    return seen
  }

  it('raiders break down a door, then get in', () => {
    const history = playOut(createDefenseBattle(setup({ strength: 4 })), 30)
    const last = history[history.length - 1]
    expect(last.units.filter(isDoor).some((door) => door.hp <= 0)).toBe(true)
    expect(last.log.join(' ')).not.toContain('undefined')
  })

  it('ambushers go for the carts and win if nobody stops them', () => {
    const history = playOut(createAmbushBattle(setup({ strength: 4 })), 30)
    const last = history[history.length - 1]
    expect(last.result).toBe('lost')
    expect(last.units.filter(isCart).some((cart) => cart.hp < cart.maxHp)).toBe(true)
  })
})

describe('a fight with its enemies picked by hand (the Info tab playground)', () => {
  const picked = ['troll_mortarman', 'bandit_brute', 'skeleton', 'bandit_brute']

  it('an ambush brings exactly the enemies picked, in that order', () => {
    const battle = createAmbushBattle(setup({ enemies: picked }))
    expect(enemies(battle).map((unit) => unit.kind)).toEqual(picked)
    expect(enemies(battle).every(isEdge)).toBe(true)
  })

  it('a defense brings exactly the enemies picked, outside the wall', () => {
    const battle = createDefenseBattle(setup({ enemies: picked }))
    expect(enemies(battle).map((unit) => unit.kind)).toEqual(picked)
    expect(enemies(battle).every((unit) => unit.tile.x > WALL_COLUMN)).toBe(true)
  })

  it('the challenge rating picked makes them tougher', () => {
    const easy = enemies(createAmbushBattle(setup({ enemies: ['bandit'], challengeRating: 1 })))[0]
    const hard = enemies(createAmbushBattle(setup({ enemies: ['bandit'], challengeRating: 3 })))[0]
    expect(hard.maxHp).toBeGreaterThan(easy.maxHp)
  })

  it('kinds that are not real enemies are left out', () => {
    const battle = createAmbushBattle(setup({ enemies: ['bandit', 'not-an-enemy'] }))
    expect(enemies(battle).map((unit) => unit.kind)).toEqual(['bandit'])
  })
})
