import { describe, expect, it } from 'vitest'
import { noTroops } from '../../config/troops'
import { livingUnits } from '../battleState'
import { endTurn, waitUnit } from '../playerTurn'
import { createPlaygroundBattle, runPlaygroundCommand, type PlaygroundSetup } from '../playground'

const setup = (overrides: Partial<PlaygroundSetup> = {}): PlaygroundSetup => ({
  map: 'ambush',
  troops: { ...noTroops(), guard: 2, rifleman: 1 },
  enemies: ['bandit', 'bandit_archer'],
  garrisonLevel: 1,
  challengeRating: 1,
  ...overrides,
})

describe('createPlaygroundBattle', () => {
  it('sets up an ambush with the troops and enemies picked', () => {
    const { battle } = createPlaygroundBattle(setup(), 5)
    expect(battle.units.some((unit) => unit.structure === 'cart')).toBe(true)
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
