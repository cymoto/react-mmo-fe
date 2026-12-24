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
