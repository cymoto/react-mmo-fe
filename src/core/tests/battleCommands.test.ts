import { describe, expect, it } from 'vitest'
import { noTroops } from '../../config/troops'
import { createPlaygroundBattle } from '../../battle/setup/playground'
import { SeededDice } from '../random'
import { BATTLE_ACTION_TYPES, battleCommandOf, isBattleAction } from '../battleCommands'
import { LOCAL_PLAYER, type Action } from '../actions'

describe('battleCommandOf', () => {
  // A small playground battle: one rifleman against one bandit.
  const { battle } = createPlaygroundBattle(
    { map: 'ambush', troops: { ...noTroops(), rifleman: 1 }, enemies: ['bandit'], garrisonLevel: 1, challengeRating: 1 },
    3,
  )
  const RIFLEMAN = 'troop-rifleman-1'

  it('turns a battle action into a command that runs on a battle', () => {
    const command = battleCommandOf({ type: 'endTurn', player: LOCAL_PLAYER })
    expect(command).not.toBeNull()
    expect(command!(battle, new SeededDice(1)).turn).toBeGreaterThan(battle.turn)
  })

  it('gives null for an action that is not a battle command', () => {
    expect(battleCommandOf({ type: 'markMailRead', player: LOCAL_PLAYER } as never)).toBeNull()
    expect(isBattleAction({ type: 'markMailRead', player: LOCAL_PLAYER } as never)).toBe(false)
  })

  it('has a command for every battle action type, so a type listed as a battle action is never dropped', () => {
    for (const type of BATTLE_ACTION_TYPES) {
      const action = { type, player: LOCAL_PLAYER } as unknown as Action
      expect(isBattleAction(action), type).toBe(true)
      expect(battleCommandOf(action), type).not.toBeNull()
    }
  })

  // Each of these is a command, but the rifleman can't do it, so the battle comes back unchanged.
  it.each<[string, Action]>([
    ['an item when they carry none', { type: 'useItem', unit: RIFLEMAN, item: 'potion', target: RIFLEMAN, player: LOCAL_PLAYER }],
    ['the default captain’s pistol when they have none', { type: 'shootPistol', unit: RIFLEMAN, target: 'e1', player: LOCAL_PLAYER }],
    ['a Fae talent when they have no talents', { type: 'useFaeTalent', unit: RIFLEMAN, talent: 'sparkleshield', player: LOCAL_PLAYER }],
    ['a Fae talent that does not exist', { type: 'useFaeTalent', unit: RIFLEMAN, talent: 'toString', player: LOCAL_PLAYER } as never],
    ['Noelani’s Dash when they have no Dash', { type: 'dash', unit: RIFLEMAN, to: { x: 0, y: 0 }, player: LOCAL_PLAYER }],
  ])('turns %s into a command that changes nothing', (_what, action) => {
    const command = battleCommandOf(action)
    expect(command).not.toBeNull()
    expect(command!(battle, new SeededDice(1))).toBe(battle)
  })
})
