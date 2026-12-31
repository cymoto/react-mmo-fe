import { describe, expect, it } from 'vitest'
import { noTroops } from '../../config/troops'
import { createPlaygroundBattle } from '../../battle/setup/playground'
import { SeededDice } from '../random'
import { battleCommandOf } from '../battleCommands'
import { LOCAL_PLAYER } from '../actions'

describe('battleCommandOf', () => {
  const { battle } = createPlaygroundBattle(
    { map: 'ambush', troops: { ...noTroops(), guard: 1 }, enemies: ['bandit'], garrisonLevel: 1, challengeRating: 1 },
    3,
  )

  it('turns a battle action into a command that runs on a battle', () => {
    const command = battleCommandOf({ type: 'endTurn', player: LOCAL_PLAYER })
    expect(command).not.toBeNull()
    expect(command!(battle, new SeededDice(1)).turn).toBeGreaterThan(battle.turn)
  })

  it('gives null for an action that is not a battle command', () => {
    expect(battleCommandOf({ type: 'markMailRead', player: LOCAL_PLAYER } as never)).toBeNull()
  })
})

describe('battleCommandOf for an item', () => {
  it('turns useItem into a command (a rifleman with no items changes nothing)', () => {
    const { battle } = createPlaygroundBattle(
      { map: 'ambush', troops: { ...noTroops(), rifleman: 1 }, enemies: ['bandit'], garrisonLevel: 1, challengeRating: 1 },
      3,
    )
    const command = battleCommandOf({ type: 'useItem', unit: 'troop-rifleman-1', item: 'potion', target: 'troop-rifleman-1', player: LOCAL_PLAYER })
    expect(command).not.toBeNull()
    expect(command!(battle, new SeededDice(1))).toBe(battle)
  })
})

describe('battleCommandOf for the default captain’s pistol', () => {
  it('turns shootPistol into a command (someone with no pistol changes nothing)', () => {
    const { battle } = createPlaygroundBattle(
      { map: 'ambush', troops: { ...noTroops(), rifleman: 1 }, enemies: ['bandit'], garrisonLevel: 1, challengeRating: 1 },
      3,
    )
    const command = battleCommandOf({ type: 'shootPistol', unit: 'troop-rifleman-1', target: 'e1', player: LOCAL_PLAYER })
    expect(command).not.toBeNull()
    expect(command!(battle, new SeededDice(1))).toBe(battle)
  })
})

describe('battleCommandOf for Noelani’s Dash', () => {
  it('turns useFaeTalent into a command (someone without talents, or an unknown talent, changes nothing)', () => {
    const { battle } = createPlaygroundBattle(
      { map: 'ambush', troops: { ...noTroops(), rifleman: 1 }, enemies: ['bandit'], garrisonLevel: 1, challengeRating: 1 },
      3,
    )
    const talent = battleCommandOf({ type: 'useFaeTalent', unit: 'troop-rifleman-1', talent: 'sparkleshield', player: LOCAL_PLAYER })
    expect(talent!(battle, new SeededDice(1))).toBe(battle)
    const unknown = battleCommandOf({ type: 'useFaeTalent', unit: 'troop-rifleman-1', talent: 'toString', player: LOCAL_PLAYER })
    expect(unknown!(battle, new SeededDice(1))).toBe(battle)
  })

  it('turns dash into a command (someone without Dash changes nothing)', () => {
    const { battle } = createPlaygroundBattle(
      { map: 'ambush', troops: { ...noTroops(), rifleman: 1 }, enemies: ['bandit'], garrisonLevel: 1, challengeRating: 1 },
      3,
    )
    const command = battleCommandOf({ type: 'dash', unit: 'troop-rifleman-1', to: { x: 0, y: 0 }, player: LOCAL_PLAYER })
    expect(command).not.toBeNull()
    expect(command!(battle, new SeededDice(1))).toBe(battle)
  })
})
