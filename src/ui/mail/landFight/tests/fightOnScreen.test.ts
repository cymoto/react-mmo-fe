import { describe, expect, it } from 'vitest'
import { LOCAL_PLAYER } from '../../../../core/actions'
import { applyAction } from '../../../../core/applyAction'
import { runFightCommand } from '../../../../map/raids/fightBattles'
import { gameWithAmbush } from '../../../../map/tests/testFights'
import { fightOnScreen, shownFightDetails } from '../fightOnScreen'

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

describe('shownFightDetails', () => {
  it('reads a fight under way: its id, kind, village and battle, with no result yet', () => {
    const shown = fightOnScreen(started())!
    const details = shownFightDetails(shown)
    expect(details).toMatchObject({ fightId: 'f1', kind: 'ambush', villageName: 'Ashford', result: null })
    expect(details.battle).toBe('fight' in shown && shown.fight.battle)
  })

  it('reads a finished fight from its result', () => {
    const over = runFightCommand(started(), 'f1', (battle) => ({ ...battle, result: 'won' }))
    const shown = fightOnScreen(over)!
    const details = shownFightDetails(shown)
    expect(details).toMatchObject({ fightId: 'f1', kind: 'ambush', villageName: 'Ashford' })
    expect(details.result?.result).toBe('won')
    expect(details.battle).toBe(details.result?.battle)
  })
})
