/**
 * The default captain's turn on a ship's deck (see captainTurn.ts): Shoot (the pistol) and
 * Attack (the sword) are two separate actions, each once a turn, at any enemies, in either
 * order, and he can walk the rest of his move between them.
 */
import { describe, expect, it } from 'vitest'
import { PISTOL_RANGE } from '../../../config/boarding'
import { HIT_RADIUS } from '../../../config/aimingGame'
import { SeededDice } from '../../../core/random'
import { findUnit, moveTargets } from '../../battleState'
import { tileKey } from '../../grid'
import { makeTestBattle } from '../../tests/testBattle'
import { makeTestUnit } from '../../tests/testUnit'
import { attackUnit, canAttack, moveUnit, waitUnit } from '../../turns/playerTurn'
import { startPlayerTurn } from '../../turns/newTurn'
import { canShootPistol, shootPistolAt } from '../captainTurn'

/** Dice that never dodge (every roll is high enough to hit, see combat.ts) but always roll the same. */
const dice = () => new SeededDice(7)

// The captain walks 3 tiles a turn (the test unit's move).
const officer = makeTestUnit({
  id: 'officer',
  name: 'Captain',
  kind: 'navy_captain',
  tile: { x: 0, y: 0 },
  attack: 4,
  agility: 0,
  ability: { kind: 'pistolAndSword', pistolRange: PISTOL_RANGE, pistolAttack: 5 },
})
// A second party member, so the turn doesn't end by itself once the captain is done.
const sailor = makeTestUnit({ id: 'a2', name: 'Sailor', tile: { x: 0, y: 5 } })
const pirate = (id: string, x: number, y: number) => makeTestUnit({ id, name: id, side: 'enemy', tile: { x, y }, hp: 40, maxHp: 40, agility: 0, noDodge: true })

describe('canShootPistol', () => {
  it('reaches an enemy up to PISTOL_RANGE away, which his sword alone can’t', () => {
    const battle = makeTestBattle([officer, sailor, pirate('far', 2, 0)])
    expect(canShootPistol(battle, officer, findUnit(battle, 'far')!)).toBe(true)
    expect(canAttack(officer, findUnit(battle, 'far')!, battle.map)).toBe(false)
  })

  it('not further than that, not at an ally, and only for a unit with a pistol', () => {
    const battle = makeTestBattle([officer, sailor, pirate('far', 3, 0)])
    expect(canShootPistol(battle, officer, findUnit(battle, 'far')!)).toBe(false)
    expect(canShootPistol(battle, officer, sailor)).toBe(false)
    const swordsman = { ...officer, ability: null, tile: { x: 2, y: 1 } }
    expect(canShootPistol(battle, swordsman, findUnit(battle, 'far')!)).toBe(false)
  })
})

describe('Shoot and Attack: two actions in one turn', () => {
  it('shoots one enemy and then slashes another, and only then has he acted', () => {
    const battle = makeTestBattle([officer, sailor, pirate('far', 2, 0), pirate('near', 0, 1)])
    const shot = shootPistolAt(battle, 'officer', 'far', dice())
    expect(findUnit(shot, 'far')!.hp).toBeLessThan(40)
    expect(findUnit(shot, 'officer')).toMatchObject({ acted: false, attack: 4, attackRange: 1 })
    const slashed = attackUnit(shot, 'officer', 'near', dice())
    expect(findUnit(slashed, 'near')!.hp).toBeLessThan(40)
    expect(findUnit(slashed, 'officer')).toMatchObject({ acted: true })
    expect(slashed.scenes).toHaveLength(2)
  })

  it('works the other way round too: slash first, then shoot', () => {
    const battle = makeTestBattle([officer, sailor, pirate('far', 2, 0), pirate('near', 0, 1)])
    const slashed = attackUnit(battle, 'officer', 'near', dice())
    expect(findUnit(slashed, 'officer')).toMatchObject({ acted: false })
    const shot = shootPistolAt(slashed, 'officer', 'far', dice())
    expect(findUnit(shot, 'officer')).toMatchObject({ acted: true })
  })

  it('each weapon only once a turn', () => {
    const battle = makeTestBattle([officer, sailor, pirate('p1', 1, 0)])
    const shot = shootPistolAt(battle, 'officer', 'p1', dice())
    expect(shootPistolAt(shot, 'officer', 'p1', dice())).toBe(shot)
    const slashed = attackUnit(battle, 'officer', 'p1', dice())
    expect(attackUnit(slashed, 'officer', 'p1', dice())).toBe(slashed)
  })

  it('walks, shoots, walks the rest of his move, then slashes', () => {
    const battle = makeTestBattle([officer, sailor, pirate('far', 3, 0), pirate('near', 2, 2)])
    // Walk 1 tile (of 3), then shoot the enemy 2 tiles away.
    const walked = moveUnit(battle, 'officer', { x: 1, y: 0 })
    const shot = shootPistolAt(walked, 'officer', 'far', dice())
    const afterShot = findUnit(shot, 'officer')!
    expect(afterShot).toMatchObject({ moved: false, acted: false, movedFrom: null })
    // 2 steps left: 2,1 (2 steps away) is reachable, 1,3 (3 steps) isn't.
    const reach = moveTargets(shot, afterShot)
    expect(reach.has(tileKey({ x: 2, y: 1 }))).toBe(true)
    expect(reach.has(tileKey({ x: 1, y: 3 }))).toBe(false)
    // The sword can't reach the other enemy from here, but can once he's walked on.
    expect(attackUnit(shot, 'officer', 'near', dice())).toBe(shot)
    const slashed = attackUnit(moveUnit(shot, 'officer', { x: 2, y: 1 }), 'officer', 'near', dice())
    expect(findUnit(slashed, 'near')!.hp).toBeLessThan(40)
    expect(findUnit(slashed, 'officer')).toMatchObject({ acted: true, tile: { x: 2, y: 1 } })
  })

  it('once he has walked his whole move, he stays put but can still use the other weapon', () => {
    const battle = makeTestBattle([officer, sailor, pirate('far', 5, 0), pirate('near', 3, 1)])
    const walked = moveUnit(battle, 'officer', { x: 3, y: 0 })
    const slashed = attackUnit(walked, 'officer', 'near', dice())
    expect(findUnit(slashed, 'officer')).toMatchObject({ moved: true, acted: false })
    expect(moveUnit(slashed, 'officer', { x: 2, y: 0 })).toBe(slashed)
    expect(findUnit(shootPistolAt(slashed, 'officer', 'far', dice()), 'officer')).toMatchObject({ acted: true })
  })

  it('waiting after one weapon ends his go', () => {
    const battle = makeTestBattle([officer, sailor, pirate('p1', 1, 0)])
    const waited = waitUnit(shootPistolAt(battle, 'officer', 'p1', dice()), 'officer', dice())
    expect(findUnit(waited, 'officer')).toMatchObject({ acted: true })
  })

  it('both weapons are back at the start of the next turn, with his full move', () => {
    const battle = makeTestBattle([officer, sailor, pirate('p1', 1, 0)])
    const used = attackUnit(shootPistolAt(battle, 'officer', 'p1', dice()), 'officer', 'p1', dice())
    const next = findUnit(startPlayerTurn(used), 'officer')!
    expect(next.splitTurn).toBeUndefined()
    expect(next).toMatchObject({ acted: false, moved: false })
  })
})

describe('the pistol shot goes through the aiming game', () => {
  const battle = makeTestBattle([officer, sailor, pirate('far', 2, 0)])

  it('a miss does no damage but uses the pistol', () => {
    const missed = shootPistolAt(battle, 'officer', 'far', dice(), { offCentre: HIT_RADIUS + 1 })
    expect(findUnit(missed, 'far')!.hp).toBe(40)
    expect(missed.log.at(-1)).toContain('misses')
    expect(shootPistolAt(missed, 'officer', 'far', dice())).toBe(missed)
  })

  it('a bullseye hits harder than a plain hit', () => {
    const plain = findUnit(shootPistolAt(battle, 'officer', 'far', dice(), { offCentre: HIT_RADIUS }), 'far')!.hp
    const bullseye = findUnit(shootPistolAt(battle, 'officer', 'far', dice(), { offCentre: 0 }), 'far')!.hp
    expect(bullseye).toBeLessThan(plain)
  })
})
