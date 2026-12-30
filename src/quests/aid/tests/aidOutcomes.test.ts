/** How an aid quest's convoy battles and sea fights end: what's still carried, and what's lost. */
import { describe, expect, it } from 'vitest'
import { AID_STOP_PLANS } from '../../../config/aidQuests'
import { isCart } from '../../../battle/board/structures'
import type { Battle } from '../../../battle/battleState'
import { createAidConvoyBattle } from '../../../battle/garrison/aidConvoyBattle'
import { SeededDice } from '../../../core/random'
import { makeTestAdventurer } from '../../../heroes/tests/testAdventurer'
import { emptySupplies } from '../../../map/resources'
import { createSeaFightBattle } from '../../../naval/fleets/fleetBattles'
import type { NavalBattle } from '../../../naval/navalBattle'
import { portShip } from '../../../port/tests/testPort'
import { emptyNextFight } from '../../story/context'
import { afterConvoyBattle } from '../aidConvoy'
import { aidFailed, type AidRun } from '../aidQuest'
import { afterSeaFight } from '../aidSea'

const run = (changes: Partial<AidRun> = {}): AidRun => ({
  kingdom: 'Valdor',
  route: 'naval',
  cargo: { food: 140, medicine: 70 },
  convoyStrength: 1,
  pirateRating: 2,
  plan: [...AID_STOP_PLANS.naval],
  carried: { food: 140, medicine: 70 },
  ships: [],
  seaBattle: null,
  lost: false,
  ...changes,
})

describe('afterConvoyBattle', () => {
  const convoy = (): Battle =>
    createAidConvoyBattle({
      party: [makeTestAdventurer({ id: 'a1' })],
      hp: { a1: 20 },
      statBonus: {},
      nextFight: emptyNextFight(),
      strength: 1,
      challengeRating: 1,
      supplies: emptySupplies(),
      dice: new SeededDice(2),
    })

  it('keeps all the cargo when the carts came through untouched', () => {
    const won = { ...convoy(), result: 'won' as const }
    expect(afterConvoyBattle(run(), won).aid.carried).toEqual({ food: 140, medicine: 70 })
  })

  it('loses a destroyed cart’s share of the cargo', () => {
    const battle = convoy()
    let destroyedOne = false
    const units = battle.units.map((unit) => {
      if (!isCart(unit) || destroyedOne) return unit
      destroyedOne = true
      return { ...unit, hp: 0 }
    })
    const after = afterConvoyBattle(run(), { ...battle, units, result: 'won' })
    // 6 of 7 carts kept their share: 140 x 6/7 = 120, 70 x 6/7 = 60.
    expect(after.aid.carried).toEqual({ food: 120, medicine: 60 })
    expect(after.outcome.join(' ')).toContain('1 cart was destroyed')
  })

  it('fails the quest when the battle is lost', () => {
    const after = afterConvoyBattle(run(), { ...convoy(), result: 'lost' })
    expect(aidFailed(after.aid)).toBe(true)
  })
})

describe('afterSeaFight', () => {
  const ships = [portShip('s1', 'transport', 3, 6), portShip('s2', 'transport', 3, 6), portShip('s3', 'escort')]
  const sea = (): NavalBattle => createSeaFightBattle(ships, [{ id: 'pirate-1', kind: 'skiff', crew: 3, riflemen: 6 }], 4)
  /** The sea fight won, with the pirates gone and these of the player's ships sunk. */
  const wonWithout = (sunk: string[]): NavalBattle => {
    const battle = sea()
    return { ...battle, ships: battle.ships.filter((ship) => ship.side === 'player' && !sunk.includes(ship.id)), result: 'won' }
  }

  it('sails on with every ship and all the cargo after a clean win', () => {
    const after = afterSeaFight(run({ ships }), wonWithout([]))
    expect(after.aid.ships.map((ship) => ship.id)).toEqual(['s1', 's2', 's3'])
    expect(after.aid.carried).toEqual({ food: 140, medicine: 70 })
  })

  it('loses a sunk transport’s share (an escort carries none)', () => {
    const after = afterSeaFight(run({ ships }), wonWithout(['s1', 's3']))
    expect(after.aid.carried).toEqual({ food: 70, medicine: 35 })
    expect(after.aid.ships.map((ship) => ship.id)).toEqual(['s2'])
  })

  it('fails the quest when no transport is left, or the fight is lost', () => {
    expect(aidFailed(afterSeaFight(run({ ships }), wonWithout(['s1', 's2'])).aid)).toBe(true)
    expect(aidFailed(afterSeaFight(run({ ships }), { ...sea(), result: 'lost' }).aid)).toBe(true)
  })
})
