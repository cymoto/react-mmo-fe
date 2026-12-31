/**
 * Vairess's punch (see lunge.ts, n): she lunges up to 3 tiles in a straight line (Dash's line rules:
 * through units and over lakes, never through a mountain, onto a free tile) to a tile next to the
 * enemy, then punches once through the strike game. No lunge when she's already next to it. One punch
 * a turn, walking before and after; after a punch no Fae talent that turn, and the other way round (n).
 */
import { describe, expect, it } from 'vitest'
import { SeededDice } from '../../../core/random'
import { findUnit, type Battle } from '../../../battle/battleState'
import { tileKey, type BattleMap } from '../../../battle/grid'
import { makeTestBattle } from '../../../battle/tests/testBattle'
import { makeTestUnit } from '../../../battle/tests/testUnit'
import { attackUnit, canAttack, moveUnit } from '../../../battle/turns/playerTurn'
import { startPlayerTurn } from '../../../battle/turns/newTurn'
import type { BattleUnit } from '../../../battle/units'
import { canPunch, punchAt, punchLanding, punchReachTiles } from '../lunge'
import { afterHeroAction } from '../heroTurn'
import { hasActionLeft } from '../oneAction'
import { VAIRESS_FISTS } from '../../tests/heroKits'

const dice = () => new SeededDice(3)
const openMap = (changes: Partial<BattleMap> = {}): BattleMap => ({ cols: 12, rows: 9, walls: [], lakes: [], forests: [], ...changes })
const vairess = makeTestUnit({
  id: 'vairess',
  name: 'Vairess',
  uniqueHeroId: 'vairess',
  tile: { x: 0, y: 4 },
  attack: 13,
  flies: true,
  talents: ['fairydust', 'sparkleshield', 'blink', 'faeTrick'],
  counterAttack: true,
})
const friend = makeTestUnit({ id: 'a2', name: 'Friend', tile: { x: 11, y: 8 } })
const bandit = (id: string, x: number, y: number, changes: Partial<BattleUnit> = {}) =>
  makeTestUnit({ id, name: id, side: 'enemy', tile: { x, y }, hp: 40, maxHp: 40, noDodge: true, agility: 0, ...changes })
const her = (battle: Battle) => findUnit(battle, 'vairess')!

describe('where her lunge lands', () => {
  it('nowhere when she is already next to the enemy: she punches from where she stands', () => {
    const battle = makeTestBattle([vairess, friend, bandit('e', 1, 4)], { map: openMap() })
    expect(punchLanding(battle, her(battle), findUnit(battle, 'e')!)).toEqual(vairess.tile)
  })

  it('the nearest free tile next to the enemy in a straight line, up to her lunge’s reach', () => {
    const battle = makeTestBattle([vairess, friend, bandit('e', VAIRESS_FISTS.lungeTiles + 1, 4)], { map: openMap() })
    expect(punchLanding(battle, her(battle), findUnit(battle, 'e')!)).toEqual({ x: VAIRESS_FISTS.lungeTiles, y: 4 })
  })

  it('not out of reach, and never diagonally', () => {
    const far = makeTestBattle([vairess, friend, bandit('e', VAIRESS_FISTS.lungeTiles + 2, 4)], { map: openMap() })
    expect(punchLanding(far, her(far), findUnit(far, 'e')!)).toBeNull()
    // Two across and two down: no straight line ends next to it within 3... except one step down then across? No: one line only.
    const diagonal = makeTestBattle([vairess, friend, bandit('e', 3, 7)], { map: openMap() })
    expect(punchLanding(diagonal, her(diagonal), findUnit(diagonal, 'e')!)).toBeNull()
  })

  it('a tile in line beside the enemy counts too (it only has to be next to it)', () => {
    // She's at (0,4); the enemy at (2,3) is next to (2,4), two tiles to her right.
    const battle = makeTestBattle([vairess, friend, bandit('e', 2, 3)], { map: openMap() })
    expect(punchLanding(battle, her(battle), findUnit(battle, 'e')!)).toEqual({ x: 2, y: 4 })
  })

  it('goes over lakes and through units, but never through a mountain, and lands only on a free tile', () => {
    const overLake = makeTestBattle([vairess, friend, bandit('e', 3, 4)], { map: openMap({ lakes: [{ x: 1, y: 4 }] }) })
    expect(punchLanding(overLake, her(overLake), findUnit(overLake, 'e')!)).toEqual({ x: 2, y: 4 })
    const mountain = makeTestBattle([vairess, friend, bandit('e', 3, 4)], { map: openMap({ walls: [{ x: 1, y: 4 }] }) })
    expect(punchLanding(mountain, her(mountain), findUnit(mountain, 'e')!)).toBeNull()
    const blocked = makeTestBattle([vairess, friend, bandit('e', 3, 4), bandit('e2', 2, 4)], { map: openMap() })
    // (2,4) is taken, so the enemy at (3,4) can't be reached along that line; e2 itself can (from (1,4)).
    expect(punchLanding(blocked, her(blocked), findUnit(blocked, 'e')!)).toBeNull()
    expect(punchLanding(blocked, her(blocked), findUnit(blocked, 'e2')!)).toEqual({ x: 1, y: 4 })
  })
})

describe('who she can punch', () => {
  it('an enemy her lunge reaches, never an ally', () => {
    const battle = makeTestBattle([vairess, { ...friend, tile: { x: 2, y: 4 } }, bandit('e', 3, 4)], { map: openMap() })
    expect(canPunch(battle, her(battle), findUnit(battle, 'a2')!)).toBe(false)
    // Through her friend at (2,4)? The tile next to the enemy along her line is (2,4), which is taken.
    expect(canPunch(battle, her(battle), findUnit(battle, 'e')!)).toBe(false)
  })

  it('only for a unit with fists', () => {
    const battle = makeTestBattle([{ ...vairess, uniqueHeroId: 'noelani' }, friend, bandit('e', 1, 4)], { map: openMap() })
    expect(canPunch(battle, her(battle), findUnit(battle, 'e')!)).toBe(false)
  })

  it('lights up the tiles she could punch: next to her and next to every landing', () => {
    const battle = makeTestBattle([vairess, friend], { map: openMap() })
    const tiles = punchReachTiles(battle, her(battle))
    expect(tiles.has(tileKey({ x: 1, y: 4 }))).toBe(true)
    expect(tiles.has(tileKey({ x: VAIRESS_FISTS.lungeTiles + 1, y: 4 }))).toBe(true)
    expect(tiles.has(tileKey({ x: VAIRESS_FISTS.lungeTiles + 2, y: 4 }))).toBe(false)
    expect(tiles.has(tileKey(vairess.tile))).toBe(false)
  })
})

describe('punching', () => {
  it('lunges next to the enemy and hits it, and she can still walk', () => {
    const battle = makeTestBattle([vairess, friend, bandit('e', 3, 4)], { map: openMap() })
    const punched = punchAt(battle, 'vairess', 'e', dice())
    expect(her(punched).tile).toEqual({ x: 2, y: 4 })
    expect(findUnit(punched, 'e')!.hp).toBeLessThan(40)
    expect(her(punched).acted).toBe(false)
    expect(her(punched).splitTurn?.attacked).toBe(true)
  })

  it('is her normal attack (the Attack command, through the strike game)', () => {
    const battle = makeTestBattle([vairess, friend, bandit('e', 3, 4)], { map: openMap() })
    const weak = attackUnit(battle, 'vairess', 'e', dice(), undefined, { position: 1 })
    const strong = attackUnit(battle, 'vairess', 'e', dice(), undefined, { position: 0 })
    expect(findUnit(strong, 'e')!.hp).toBeLessThan(findUnit(weak, 'e')!.hp)
  })

  it('only once a turn, and back on your next turn', () => {
    const battle = makeTestBattle([vairess, friend, bandit('e', 1, 4)], { map: openMap() })
    const once = punchAt(battle, 'vairess', 'e', dice())
    const hpAfterOne = findUnit(once, 'e')!.hp
    expect(findUnit(punchAt(once, 'vairess', 'e', dice()), 'e')!.hp).toBe(hpAfterOne)
    expect(canAttack(her(once), findUnit(once, 'e')!, once.map)).toBe(false)
    const nextTurn = startPlayerTurn(once)
    expect(canPunch(nextTurn, her(nextTurn), findUnit(nextTurn, 'e')!)).toBe(true)
  })

  it('locks in her walk before it and leaves her the rest of her move after', () => {
    const battle = makeTestBattle([vairess, friend, bandit('e', 4, 3)], { map: openMap() })
    const walked = moveUnit(battle, 'vairess', { x: 1, y: 3 })
    const punched = punchAt(walked, 'vairess', 'e', dice())
    expect(her(punched).tile).toEqual({ x: 3, y: 3 })
    expect(her(punched).splitTurn?.stepsUsed).toBe(2)
    expect(her(punched).movedFrom).toBeNull()
  })

  it('brings the enemy’s counter attack, and she hits back at a melee hit herself', () => {
    const battle = makeTestBattle([vairess, friend, bandit('e', 1, 4, { counterAttack: true, attack: 5 })], { map: openMap() })
    const punched = punchAt(battle, 'vairess', 'e', dice())
    expect(her(punched).hp).toBeLessThan(vairess.hp)
  })

  it('is not allowed after a Fae talent this turn (n: an attack or one talent, never both)', () => {
    const battle = makeTestBattle([vairess, friend, bandit('e', 1, 4)], { map: openMap() })
    const talented = { ...battle, units: battle.units.map((unit) => (unit.id === 'vairess' ? afterHeroAction(battle, unit, 'talent') : unit)) }
    expect(hasActionLeft(her(talented))).toBe(false)
    expect(canPunch(talented, her(talented), findUnit(talented, 'e')!)).toBe(false)
    expect(punchAt(talented, 'vairess', 'e', dice())).toBe(talented)
  })

  it('uses up her one action, so no talent after it', () => {
    const battle = makeTestBattle([vairess, friend, bandit('e', 1, 4)], { map: openMap() })
    expect(hasActionLeft(her(battle))).toBe(true)
    expect(hasActionLeft(her(punchAt(battle, 'vairess', 'e', dice())))).toBe(false)
  })

  it('ends her go when there is nothing left: no walk left after the punch', () => {
    const stuck = { ...vairess, moveRange: 0 }
    const battle = makeTestBattle([stuck, friend, bandit('e', 2, 4)], { map: openMap() })
    expect(her(punchAt(battle, 'vairess', 'e', dice())).acted).toBe(true)
  })
})
