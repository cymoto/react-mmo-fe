import { describe, expect, it } from 'vitest'
import { emptyResources } from '../../../../map/resources'
import { createSeaFightBattle } from '../../../../naval/fleets/fleetBattles'
import type { NavalFight, NavalFightResult } from '../../../../port/raids/navalFights'
import { gameWithPort, portShip } from '../../../../port/tests/testPort'
import { navalFightOnScreen } from '../navalFightOnScreen'
import { navalFightTitle, navalResultLines, pirateFleetText } from '../navalFightText'

const skiff = { id: 'pirate-1', kind: 'skiff' as const, crew: 3, riflemen: 6 }
const battle = createSeaFightBattle([portShip('s1')], [skiff], 3)
const fight = (changes: Partial<NavalFight> = {}): NavalFight => ({ id: 'n1', kind: 'seaFight', trip: 't1', pirates: [skiff], seed: 1, startedAt: 0, battle: null, ships: [], wallCannons: 0, ...changes })
const result = (changes: Partial<NavalFightResult> = {}): NavalFightResult => ({ fight: 'n1', kind: 'portRaid', result: 'won', shipsLost: [], wallCannonsLost: 0, resourcesLost: emptyResources(), battle, ...changes })

describe('which naval fight the Mail tab shows', () => {
  it('shows nothing while no naval battle is on and no result waits', () => {
    expect(navalFightOnScreen(gameWithPort({ fights: [fight()] }))).toBeNull()
  })

  it('shows the fight whose battle is on', () => {
    expect(navalFightOnScreen(gameWithPort({ fights: [fight(), fight({ id: 'n2', battle })] }))).toEqual({ fightId: 'n2', kind: 'seaFight', battle, result: null })
  })

  it('shows how the last one ended, until it’s dismissed', () => {
    const ended = result()
    expect(navalFightOnScreen(gameWithPort({ fightResult: ended }))).toEqual({ fightId: 'n1', kind: 'portRaid', battle, result: ended })
  })
})

describe('naval fight words', () => {
  it('names the fight', () => {
    expect(navalFightTitle('seaFight')).toBe('Pirates at sea')
    expect(navalFightTitle('portRaid')).toBe('Defend the port')
  })

  it('says how it ended and what was lost', () => {
    expect(navalResultLines(result())).toEqual(['You won! The pirates are driven off.', 'No ships were lost.'])
    const lost = result({ kind: 'seaFight', result: 'lost', shipsLost: ['Escort 1', 'Transport 2'], wallCannonsLost: 0 })
    expect(navalResultLines(lost)).toEqual(['You lost. The pirates took the trip’s cargo.', 'Lost for good: Escort 1, Transport 2.'])
    const emptyHanded = result({ kind: 'seaFight', shipsLost: ['Escort 1'], resourcesLost: { ...emptyResources(), copper: 9 } })
    expect(navalResultLines(emptyHanded)[0]).toBe('You won, but none of your ships was left to carry the cargo.')
    expect(navalResultLines(result({ kind: 'seaFight' }))[0]).toBe('You won! The trade trip sails on.')
    const raid = result({ result: 'lost', wallCannonsLost: 2 })
    expect(navalResultLines(raid)).toEqual(['You lost. The pirates took the port’s stockpile.', 'No ships were lost.', 'Wall cannons knocked out: 2.'])
  })
})

describe('a pirate fleet in words', () => {
  it('counts each kind, in the order they first come', () => {
    const fleet = [
      { id: 'p1', kind: 'skiff' as const, crew: 1, riflemen: 1 },
      { id: 'p2', kind: 'raider' as const, crew: 1, riflemen: 1 },
      { id: 'p3', kind: 'skiff' as const, crew: 1, riflemen: 1 },
    ]
    expect(pirateFleetText(fleet)).toBe('2 Skiffs, 1 Raider')
    expect(pirateFleetText([])).toBe('no ships')
  })
})
