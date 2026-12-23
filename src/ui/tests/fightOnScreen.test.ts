import { describe, expect, it } from 'vitest'
import { LOCAL_PLAYER } from '../../core/actions'
import { applyAction } from '../../core/applyAction'
import { runFightCommand } from '../../map/fightBattles'
import { gameWithAmbush } from '../../map/tests/testFights'
import { fightOnScreen } from '../fightOnScreen'

const started = () => applyAction(gameWithAmbush(), { type: 'startFight', fight: 'f1', player: LOCAL_PLAYER })

describe('fightOnScreen', () => {
  it('is nothing while fights only wait in the Mail', () => {
    expect(fightOnScreen(gameWithAmbush())).toBeNull()
  })

  it('is the fight whose battle is on, with its village’s name', () => {
    const shown = fightOnScreen(started())
    expect(shown && 'fight' in shown && shown.fight.id).toBe('f1')
    expect(shown && 'fight' in shown && shown.villageName).toBe('Ashford')
  })

  it('is the result once the battle is over, until it’s dismissed', () => {
    const over = runFightCommand(started(), 'f1', (battle) => ({ ...battle, result: 'won' }))
    const shown = fightOnScreen(over)
    expect(shown && 'result' in shown && shown.result.result).toBe('won')
    expect(fightOnScreen(applyAction(over, { type: 'dismissFightResult', player: LOCAL_PLAYER }))).toBeNull()
  })
})
