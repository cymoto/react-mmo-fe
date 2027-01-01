import { describe, expect, it } from 'vitest'
import { forecastAt } from '../forecastAt'
import { testBattle, testEnemy, testUnit } from '../../tests/fixtures'

const hero = testUnit({ tile: { x: 0, y: 0 } })
const nextTo = testEnemy({ tile: { x: 1, y: 0 } })
const farAway = testEnemy({ id: 'e2', tile: { x: 7, y: 5 } })
const battle = testBattle([hero, nextTo, farAway])

describe('forecastAt', () => {
  it('forecasts a hit on a target under the mouse', () => {
    const forecast = forecastAt(battle, { kind: 'acting', unit: 'a1' }, hero, new Set(['e1']), nextTo.tile)
    expect(forecast?.attacker).toBe(hero)
    expect(forecast?.target).toBe(nextTo)
  })

  it("gives none for an enemy that isn't a target, an empty tile, or no menu", () => {
    expect(forecastAt(battle, { kind: 'acting', unit: 'a1' }, hero, new Set(['e1']), farAway.tile)).toBeNull()
    expect(forecastAt(battle, { kind: 'acting', unit: 'a1' }, hero, new Set(['e1']), { x: 4, y: 4 })).toBeNull()
    expect(forecastAt(battle, { kind: 'idle' }, hero, new Set(['e1']), nextTo.tile)).toBeNull()
  })
})
