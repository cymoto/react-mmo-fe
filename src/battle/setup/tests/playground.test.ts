import { describe, expect, it } from 'vitest'
import { CART_RING_CENTRE } from '../../../config/fights'
import { WALL_COLUMN } from '../../../config/fights'
import { MAP_COLS, MAP_ROWS, SPAWN_COLUMNS } from '../../../config/terrain'
import { noTroops } from '../../../config/troops'
import { newAdventurer } from '../../../heroes/adventurers'
import { DEFAULT_HERO_LOOK } from '../../../heroes/heroLook'
import { maxHp } from '../../../heroes/stats'
import { livingUnits } from '../../battleState'
import { endTurn, waitUnit } from '../../turns/playerTurn'
import { createPlaygroundBattle, runPlaygroundCommand, type PlaygroundSetup } from '../playground'

const setup = (overrides: Partial<PlaygroundSetup> = {}): PlaygroundSetup => ({
  map: 'ambush',
  troops: { ...noTroops(), guard: 2, rifleman: 1 },
  enemies: ['bandit', 'bandit_archer'],
  garrisonLevel: 1,
  challengeRating: 1,
  heroes: [],
  boss: null,
  ...overrides,
})

/** A made-up level 1 hero with 4 in every stat and a short sword. */
const hero = (id: string) => ({
  ...newAdventurer(id, `Hero ${id}`, { strength: 4, intelligence: 4, agility: 4, wisdom: 4, faith: 4, toughness: 4 }, DEFAULT_HERO_LOOK),
  gear: { weapon: 'short-sword' as const, armor: 'leather-armor' as const },
})

describe('createPlaygroundBattle', () => {
  it('sets up an ambush with the troops and enemies picked', () => {
    const { battle } = createPlaygroundBattle(setup(), 5)
    expect(battle.units.filter((unit) => unit.structure === 'cart').length).toBe(7)
    expect(livingUnits(battle, 'enemy').map((unit) => unit.kind)).toEqual(['bandit', 'bandit_archer'])
    expect(battle.units.filter((unit) => unit.id.startsWith('troop-')).length).toBe(3)
  })

  it('sets up the walled gate for a defense', () => {
    const { battle } = createPlaygroundBattle(setup({ map: 'defense' }), 5)
    expect(battle.units.filter((unit) => unit.structure === 'door').length).toBe(2)
  })

  it('the same seed always gives the same battle, and the dice move on', () => {
    const first = createPlaygroundBattle(setup(), 9)
    expect(createPlaygroundBattle(setup(), 9)).toEqual(first)
    expect(first.seed).not.toBe(9)
  })
})

describe('heroes in the playground', () => {
  it('heroes alone can fight a garrison map, standing just outside the ring of carts', () => {
    const { battle } = createPlaygroundBattle(setup({ troops: noTroops(), heroes: [hero('hero-1')] }), 5)
    expect(battle.result).toBe('fighting')
    const unit = battle.units.find((one) => one.id === 'hero-1')!
    expect(unit.side).toBe('party')
    expect(unit.kind).toBe('adventurer')
    // Built like a real hero: full HP for their stats and level.
    expect(unit.hp).toBe(maxHp(hero('hero-1').stats, 1))
    // Outside the ring's 3 x 3 block (counting corners as one step).
    expect(Math.max(Math.abs(unit.tile.x - CART_RING_CENTRE.x), Math.abs(unit.tile.y - CART_RING_CENTRE.y))).toBe(2)
  })

  it('heroes bring no items: the playground gets no potions (n)', () => {
    const carrying = { ...hero('hero-1'), items: { potion: 3 } }
    const { battle } = createPlaygroundBattle(setup({ troops: noTroops(), heroes: [carrying] }), 5)
    expect(battle.units.find((unit) => unit.id === 'hero-1')!.items).toBeUndefined()
  })

  it('heroes stand inside the wall at the village gate, on free tiles', () => {
    const { battle } = createPlaygroundBattle(setup({ map: 'defense', heroes: [hero('hero-1'), hero('hero-2')] }), 5)
    const heroes = battle.units.filter((unit) => unit.id.startsWith('hero-'))
    expect(heroes.length).toBe(2)
    for (const unit of heroes) expect(unit.tile.x).toBeLessThan(WALL_COLUMN)
    const tiles = battle.units.map((unit) => `${unit.tile.x},${unit.tile.y}`)
    expect(new Set(tiles).size).toBe(tiles.length)
  })
})

describe('the regular quest battle map', () => {
  const quest = (overrides: Partial<PlaygroundSetup> = {}) => setup({ map: 'quest', heroes: [hero('hero-1'), hero('hero-2')], ...overrides })

  it('rolls quest terrain, with the party on the left and the enemies on the right', () => {
    const { battle } = createPlaygroundBattle(quest(), 5)
    expect(battle.map.cols).toBe(MAP_COLS)
    expect(battle.map.rows).toBe(MAP_ROWS)
    expect(battle.result).toBe('fighting')
    for (const unit of livingUnits(battle, 'party')) expect(unit.tile.x).toBeLessThan(SPAWN_COLUMNS)
    for (const unit of livingUnits(battle, 'enemy')) expect(unit.tile.x).toBeGreaterThanOrEqual(MAP_COLS - SPAWN_COLUMNS)
    expect(livingUnits(battle, 'enemy').map((unit) => unit.kind)).toEqual(['bandit', 'bandit_archer'])
  })

  it('troops fight beside the heroes', () => {
    const { battle } = createPlaygroundBattle(quest(), 5)
    expect(battle.units.filter((unit) => unit.id.startsWith('troop-')).length).toBe(3)
    expect(battle.units.filter((unit) => unit.id.startsWith('hero-')).length).toBe(2)
  })

  it('brings the boss picked, or none', () => {
    expect(createPlaygroundBattle(quest(), 5).battle.units.some((unit) => unit.kind === 'boss')).toBe(false)
    const { battle } = createPlaygroundBattle(quest({ boss: 'the Bone Abbot' }), 5)
    expect(battle.units.find((unit) => unit.kind === 'boss')?.name).toBe('The Bone Abbot')
  })

  it('is lost at once with nobody on your side', () => {
    expect(createPlaygroundBattle(quest({ heroes: [], troops: noTroops() }), 5).battle.result).toBe('lost')
  })

  it('the same seed always gives the same battle', () => {
    expect(createPlaygroundBattle(quest(), 9)).toEqual(createPlaygroundBattle(quest(), 9))
  })
})

describe('runPlaygroundCommand', () => {
  it('runs a command on the battle with the playground dice, and keeps the new seed', () => {
    const start = createPlaygroundBattle(setup(), 5)
    const after = runPlaygroundCommand(start, (battle, dice) => endTurn(battle, dice))
    expect(after.battle).not.toBe(start.battle)
    expect(after.battle.turn).toBeGreaterThan(start.battle.turn)
  })

  it('gives back the same playground when the command changes nothing', () => {
    const start = createPlaygroundBattle(setup(), 5)
    expect(runPlaygroundCommand(start, (battle, dice) => waitUnit(battle, 'nobody', dice))).toBe(start)
  })

  it('does nothing once the battle is over', () => {
    const over = createPlaygroundBattle(setup({ troops: noTroops() }), 5)
    expect(over.battle.result).toBe('lost')
    expect(runPlaygroundCommand(over, (battle, dice) => endTurn(battle, dice))).toBe(over)
  })
})
