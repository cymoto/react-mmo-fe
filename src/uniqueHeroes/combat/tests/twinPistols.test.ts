/**
 * Noelani's twin pistols (see twinPistols.ts): two shots a turn, at the same enemy or two
 * different ones, each through the aiming game, using gunpowder, with a walk between and after them.
 */
import { describe, expect, it } from 'vitest'
import { UNIQUE_HEROES } from '../../../config/uniqueHeroes'
import { WEAPONS } from '../../../config/weapons'
import { HIT_RADIUS } from '../../../config/aimingGame'
import { SeededDice } from '../../../core/random'
import { findUnit, moveTargets } from '../../../battle/battleState'
import { tileKey } from '../../../battle/grid'
import { makeTestBattle } from '../../../battle/tests/testBattle'
import { makeTestUnit } from '../../../battle/tests/testUnit'
import { attackUnit, canAttack, canShootPistol, cancelMove, moveUnit, shootPistolAt, waitUnit } from '../../../battle/turns/playerTurn'
import { startPlayerTurn } from '../../../battle/turns/newTurn'
import { supplyCost } from '../../../battle/party/supplies'
import { needsAim } from '../../../battle/minigames/aimAttempt'
import { shotsLeft, twinPistolsAttackBonus, withTwinPistolsInHand } from '../twinPistols'

const PISTOLS = UNIQUE_HEROES.noelani.pistols

/** Dice that always roll the same, so the shots are the same every run. */
const dice = () => new SeededDice(7)

// Noelani as a plain test unit: her marker is all the battle rules look at. She walks 3 tiles a turn.
const noelani = makeTestUnit({ id: 'noelani', name: 'Noelani', uniqueHeroId: 'noelani', tile: { x: 0, y: 0 }, attack: 6, agility: 0 })
// A second party member, so the turn doesn't end by itself.
const friend = makeTestUnit({ id: 'a2', name: 'Friend', tile: { x: 0, y: 5 } })
const bandit = (id: string, x: number, y: number) => makeTestUnit({ id, name: id, side: 'enemy', tile: { x, y }, hp: 60, maxHp: 60, agility: 0, noDodge: true })

describe('twin pistols in her hands', () => {
  it('reach as far as the config says and use gunpowder, whatever her unit was built with', () => {
    const inHand = withTwinPistolsInHand({ ...noelani, attackRange: 1, cantMoveAndShoot: true })
    expect(inHand).toMatchObject({ attackRange: PISTOLS.range, minAttackRange: 1, cantMoveAndShoot: false, attackKind: 'physical' })
    expect(inHand.ammo).toEqual({ kind: 'gunpowder', perAttack: PISTOLS.gunpowderPerShot })
  })

  it('hit 1.5 times as hard as a musket: the attack bonus her unit should be built with', () => {
    expect(twinPistolsAttackBonus('noelani')).toBe(Math.round(WEAPONS.musket.bonus.attack * PISTOLS.musketDamageTimes))
  })

  it('leave an ordinary unit as it is', () => {
    const hero = makeTestUnit()
    expect(withTwinPistolsInHand(hero)).toBe(hero)
    expect(shotsLeft(hero)).toBe(0)
  })

  it('always go through the aiming game and use gunpowder per shot', () => {
    expect(needsAim(noelani)).toBe(true)
    expect(supplyCost(noelani, 'pistol')).toEqual({ kind: 'gunpowder', amount: PISTOLS.gunpowderPerShot })
    expect(supplyCost(noelani, 'attack')).toEqual({ kind: 'gunpowder', amount: PISTOLS.gunpowderPerShot })
  })
})

describe('who her pistols reach', () => {
  it('an enemy up to the pistols’ range away, and not one step further', () => {
    const battle = makeTestBattle([noelani, friend, bandit('near', PISTOLS.range, 0), bandit('far', PISTOLS.range + 1, 0)])
    expect(canShootPistol(battle, noelani, findUnit(battle, 'near')!)).toBe(true)
    expect(canAttack(noelani, findUnit(battle, 'near')!, battle.map)).toBe(true)
    expect(canShootPistol(battle, noelani, findUnit(battle, 'far')!)).toBe(false)
  })

  it('not through a mountain, but over a lake, and never an ally', () => {
    const behindMountain = makeTestBattle([noelani, friend, bandit('e', 3, 0)], { map: { cols: 8, rows: 6, walls: [{ x: 1, y: 0 }], lakes: [], forests: [] } })
    expect(canShootPistol(behindMountain, noelani, findUnit(behindMountain, 'e')!)).toBe(false)
    const overLake = makeTestBattle([noelani, friend, bandit('e', 3, 0)], { map: { cols: 8, rows: 6, walls: [], lakes: [{ x: 1, y: 0 }], forests: [] } })
    expect(canShootPistol(overLake, noelani, findUnit(overLake, 'e')!)).toBe(true)
    expect(canShootPistol(overLake, noelani, friend)).toBe(false)
  })
})

describe('two shots a turn', () => {
  it('at the same enemy twice, and she still hasn’t finished her go', () => {
    const battle = makeTestBattle([noelani, friend, bandit('e', 2, 0)])
    const once = shootPistolAt(battle, 'noelani', 'e', dice())
    const twice = shootPistolAt(once, 'noelani', 'e', dice())
    expect(findUnit(once, 'e')!.hp).toBeLessThan(60)
    expect(findUnit(twice, 'e')!.hp).toBeLessThan(findUnit(once, 'e')!.hp)
    expect(shotsLeft(findUnit(twice, 'noelani')!)).toBe(0)
    expect(findUnit(twice, 'noelani')!.acted).toBe(false)
    expect(twice.scenes).toHaveLength(2)
  })

  it('or at two different enemies, the Attack command counting as one of her shots', () => {
    const battle = makeTestBattle([noelani, friend, bandit('e1', 2, 0), bandit('e2', 0, 3)])
    const first = attackUnit(battle, 'noelani', 'e1', dice())
    const second = shootPistolAt(first, 'noelani', 'e2', dice())
    expect(findUnit(second, 'e1')!.hp).toBeLessThan(60)
    expect(findUnit(second, 'e2')!.hp).toBeLessThan(60)
  })

  it('but not a third', () => {
    const battle = makeTestBattle([noelani, friend, bandit('e', 2, 0)])
    const twice = shootPistolAt(shootPistolAt(battle, 'noelani', 'e', dice()), 'noelani', 'e', dice())
    expect(canShootPistol(twice, findUnit(twice, 'noelani')!, findUnit(twice, 'e')!)).toBe(false)
    expect(shootPistolAt(twice, 'noelani', 'e', dice())).toBe(twice)
    expect(attackUnit(twice, 'noelani', 'e', dice())).toBe(twice)
  })

  it('each one uses gunpowder, and without any she can’t shoot', () => {
    const battle = makeTestBattle([noelani, friend, bandit('e', 2, 0)])
    const shot = shootPistolAt(battle, 'noelani', 'e', dice())
    expect(shot.supplies.gunpowder).toBe(battle.supplies.gunpowder - PISTOLS.gunpowderPerShot)
    const empty = { ...battle, supplies: { ...battle.supplies, gunpowder: 0 } }
    expect(shootPistolAt(empty, 'noelani', 'e', dice())).toBe(empty)
  })

  it('a missed shot does no damage but is still fired', () => {
    const battle = makeTestBattle([noelani, friend, bandit('e', 2, 0)])
    const missed = shootPistolAt(battle, 'noelani', 'e', dice(), { offCentre: HIT_RADIUS + 1 })
    expect(findUnit(missed, 'e')!.hp).toBe(60)
    expect(shotsLeft(findUnit(missed, 'noelani')!)).toBe(PISTOLS.shotsPerTurn - 1)
    expect(missed.log.at(-1)).toContain('misses')
  })

  it('her unit keeps its own numbers after a shot', () => {
    const battle = makeTestBattle([{ ...noelani, attackRange: 1 }, friend, bandit('e', 2, 0)])
    const shot = shootPistolAt(battle, 'noelani', 'e', dice())
    expect(findUnit(shot, 'noelani')!.attackRange).toBe(1)
  })
})

describe('walking between and after her shots', () => {
  it('she walks part of her move, shoots, walks the rest, shoots again, and the walk can’t be taken back', () => {
    const battle = makeTestBattle([noelani, friend, bandit('e', 6, 0)])
    const walked = moveUnit(battle, 'noelani', { x: 2, y: 0 })
    const shot = shootPistolAt(walked, 'noelani', 'e', dice())
    expect(findUnit(cancelMove(shot, 'noelani'), 'noelani')!.tile).toEqual({ x: 2, y: 0 })
    // One step of her three is left.
    const after = findUnit(shot, 'noelani')!
    expect(moveTargets(shot, after).has(tileKey({ x: 3, y: 0 }))).toBe(true)
    expect(moveTargets(shot, after).has(tileKey({ x: 4, y: 0 }))).toBe(false)
    const walkedOn = moveUnit(shot, 'noelani', { x: 3, y: 0 })
    const second = shootPistolAt(walkedOn, 'noelani', 'e', dice())
    expect(findUnit(second, 'noelani')).toMatchObject({ acted: false, moved: true })
  })

  it('after both shots she can still walk what’s left of her move, until she waits', () => {
    const battle = makeTestBattle([noelani, friend, bandit('e', 2, 0)])
    const twice = shootPistolAt(shootPistolAt(battle, 'noelani', 'e', dice()), 'noelani', 'e', dice())
    const walked = moveUnit(twice, 'noelani', { x: 0, y: 2 })
    expect(findUnit(walked, 'noelani')!.tile).toEqual({ x: 0, y: 2 })
    expect(findUnit(waitUnit(walked, 'noelani', dice()), 'noelani')!.acted).toBe(true)
  })

  it('her next turn gives her both shots back', () => {
    const battle = makeTestBattle([noelani, friend, bandit('e', 2, 0)])
    const twice = shootPistolAt(shootPistolAt(battle, 'noelani', 'e', dice()), 'noelani', 'e', dice())
    expect(shotsLeft(findUnit(startPlayerTurn(twice), 'noelani')!)).toBe(PISTOLS.shotsPerTurn)
  })
})
