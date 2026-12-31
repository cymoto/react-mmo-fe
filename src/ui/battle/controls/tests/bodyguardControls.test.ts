/**
 * Penelope's Bodyguard on the battle screen: the "Bodyguard ▸" line, its ally picker (one line per ally
 * next to her), greyed out with why (no ally next to her, already used, already attacked), and the command sent.
 */
import { describe, expect, it } from 'vitest'
import { mainItems, subItems } from '../actionPopup'
import { bodyguardCommand } from '../battleActions'
import { testBattle, testEnemy, testUnit } from '../../tests/fixtures'

const penelope = testUnit({ id: 'pen', name: 'Penelope', uniqueHeroId: 'penelope', tile: { x: 2, y: 2 } })
const bran = testUnit({ id: 'bran', name: 'Bran', tile: { x: 3, y: 2 } })
const cara = testUnit({ id: 'cara', name: 'Cara', tile: { x: 2, y: 1 } })
const far = testUnit({ id: 'far', name: 'Far', tile: { x: 7, y: 5 } })
const bandit = testEnemy({ tile: { x: 1, y: 2 } })
const guardLine = (battle: ReturnType<typeof testBattle>, unit = penelope) => mainItems(battle, unit).find((item) => item.id === 'guard')

describe('her Bodyguard line', () => {
  it('opens a picker of the allies next to her', () => {
    const battle = testBattle([penelope, bran, cara, far, bandit])
    expect(guardLine(battle)).toMatchObject({ label: 'Bodyguard ▸', enabled: true, choice: { kind: 'open', submenu: 'guard' } })
    const picks = subItems(battle, penelope, 'guard')
    expect(picks.map((line) => line.label)).toEqual(['Guard Bran', 'Guard Cara'])
    expect(picks[0].choice).toEqual({ kind: 'guard', ally: 'bran' })
  })

  it('is greyed out with no ally next to her', () => {
    expect(guardLine(testBattle([penelope, far, bandit]))).toMatchObject({ enabled: false, note: 'No ally next to her' })
  })

  it('is greyed out once she has guarded or attacked this turn', () => {
    const used = { ...penelope, splitTurn: { shot: false, slashed: false, stepsUsed: 0, guarded: true } }
    expect(guardLine(testBattle([used, bran, bandit]), used)).toMatchObject({ enabled: false, note: 'Already guarding this turn' })
    const attacked = { ...penelope, splitTurn: { shot: false, slashed: false, stepsUsed: 0, attacked: true } }
    expect(guardLine(testBattle([attacked, bran, bandit]), attacked)).toMatchObject({ enabled: false, note: 'Already attacked this turn' })
  })

  it('nobody else has it', () => {
    expect(guardLine(testBattle([bran, penelope, bandit]), bran)).toBeUndefined()
  })

  it('sends the bodyguard command', () => {
    expect(bodyguardCommand('pen', 'bran')).toEqual({ type: 'bodyguard', unit: 'pen', ally: 'bran' })
  })
})
