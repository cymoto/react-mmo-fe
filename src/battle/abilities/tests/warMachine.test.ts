/**
 * Dr Warmachine, the steam-train boss (see warMachine.ts): its long gun fires
 * twice each enemy turn, and with a hero right next to it, it sprays flame
 * instead.
 */
import { describe, expect, it } from 'vitest'
import { SeededDice } from '../../../core/random'
import eventsFile from '../../../quests/story/data/events.json'
import piecesFile from '../../../quests/story/data/pieces.json'
import { loadStory } from '../../../quests/story/loadStory'
import { describeAbility } from '../../descriptions/abilityText'
import { type EnemyAbility } from '../abilities'
import { findUnit } from '../../battleState'
import { runEnemyPhase } from '../../turns/enemyPhase'
import { planSceneEffect, type EffectActor } from '../../scenes/sceneEffects'
import { distance } from '../../grid'
import { bossUnit } from '../../enemies/enemyUnits'
import { FLAME_ACTION, flameTargets, isWarMachine, warMachineVolley } from '../warMachine'
import { makeTestBattle } from '../../tests/testBattle'
import { makeHeroAt, makeTestUnit } from '../../tests/testUnit'

const ENGINE: EnemyAbility = { kind: 'warMachine', shots: 2 }

/**
 * The war machine for these tests: attack 6 (its gun), spell power 4 (its
 * flame), a gun that reaches 6, and a resistance (Wisdom) of 10, so its hits
 * don't roll up or down.
 */
const machineAt = (x: number, y: number) =>
  makeTestUnit({ id: 'boss', name: 'Dr Warmachine', side: 'enemy', kind: 'dr_warmachine', tile: { x, y }, attack: 6, spellPower: 4, attackRange: 6, resistance: 10, hp: 40, maxHp: 40, ability: ENGINE })

/** A hero with 20 HP, defense 1 and resistance 1. */

const dice = () => new SeededDice(3)

describe('the war machine’s gun', () => {
  it('shoots twice at the same hero: two hits, each its own fight scene', () => {
    const battle = makeTestBattle([machineAt(6, 2), makeHeroAt('a1', 1, 2)])
    const after = warMachineVolley(battle, 'boss', 'a1', dice(), false)
    // Each shot: 3 + 6 attack - 1 defense = 8.
    expect(findUnit(after, 'a1')!.hp).toBe(20 - 8 - 8)
    expect(after.scenes.map((scene) => scene.action)).toEqual(['attacks', 'attacks'])
  })

  it('turns the second shot on the nearest hero it can reach once the first one falls', () => {
    const battle = makeTestBattle([machineAt(6, 2), makeHeroAt('a1', 1, 2, { hp: 5 }), makeHeroAt('far', 2, 0), makeHeroAt('near', 3, 4)])
    const after = warMachineVolley(battle, 'boss', 'a1', dice(), false)
    expect(findUnit(after, 'a1')!.hp).toBe(0)
    expect(findUnit(after, 'near')!.hp).toBe(20 - 8)
    expect(findUnit(after, 'far')!.hp).toBe(20)
  })

  it('stops shooting once the battle is over', () => {
    const battle = makeTestBattle([machineAt(6, 2), makeHeroAt('a1', 1, 2, { hp: 5 })])
    const after = warMachineVolley(battle, 'boss', 'a1', dice(), false)
    expect(after.result).toBe('lost')
    expect(after.scenes).toHaveLength(1)
  })

  it('halves the damage while the party is shielded', () => {
    const battle = makeTestBattle([machineAt(6, 2), makeHeroAt('a1', 1, 2)])
    expect(findUnit(warMachineVolley(battle, 'boss', 'a1', dice(), true), 'a1')!.hp).toBe(20 - 4 - 4)
  })
})

describe('the war machine’s flamethrower', () => {
  it('hits every hero next to it instead of shooting, and no one further away', () => {
    const left = makeHeroAt('left', 5, 2)
    const below = makeHeroAt('below', 6, 3)
    const away = makeHeroAt('away', 1, 2)
    const ally = makeTestUnit({ id: 'e1', side: 'enemy', tile: { x: 6, y: 1 } })
    const battle = makeTestBattle([machineAt(6, 2), left, below, away, ally])
    expect(flameTargets(battle, findUnit(battle, 'boss')!).map((unit) => unit.id)).toEqual(['left', 'below'])
    const after = warMachineVolley(battle, 'boss', 'away', dice(), false)
    // Two bursts of fire, each 3 + 4 spell power - 1 resistance = 6.
    expect(findUnit(after, 'left')!.hp).toBe(20 - 6 - 6)
    expect(findUnit(after, 'below')!.hp).toBe(20 - 6 - 6)
    expect(findUnit(after, 'away')!.hp).toBe(20)
    expect(findUnit(after, 'e1')!.hp).toBe(20)
    expect(after.scenes.map((scene) => scene.action)).toEqual([FLAME_ACTION, FLAME_ACTION])
  })

  it('can’t be dodged, however quick the hero is (it’s fire, not a bullet)', () => {
    const battle = makeTestBattle([machineAt(6, 2), makeHeroAt('quick', 5, 2, { agility: 20 })])
    expect(findUnit(warMachineVolley(battle, 'boss', 'quick', dice(), false), 'quick')!.hp).toBe(20 - 12)
  })

  it('goes back to the gun for its second attack once nobody is left next to it', () => {
    const battle = makeTestBattle([machineAt(6, 2), makeHeroAt('close', 5, 2, { hp: 3 }), makeHeroAt('a2', 1, 2)])
    const after = warMachineVolley(battle, 'boss', 'close', dice(), false)
    expect(findUnit(after, 'close')!.hp).toBe(0)
    expect(findUnit(after, 'a2')!.hp).toBe(20 - 8)
    expect(after.scenes.map((scene) => scene.action)).toEqual([FLAME_ACTION, 'attacks'])
  })

  it('is described for the Info tab', () => {
    expect(describeAbility(ENGINE)).toContain('2 times')
  })
})

describe('Dr Warmachine on the enemy turn', () => {
  it('is a quest villain with the machines tag', () => {
    const { library, problems } = loadStory(eventsFile, piecesFile)
    expect(problems).toEqual([])
    expect(library.villains).toContain('Dr Warmachine')
    expect(library.villainTags['Dr Warmachine']).toContain('machines')
  })

  const machine = () => bossUnit('Dr Warmachine', 1, 0, { x: 7, y: 2 })

  it('is a boss with its own picture, a long gun and the war machine ability', () => {
    expect(machine()).toMatchObject({ id: 'boss', kind: 'dr_warmachine', name: 'Dr Warmachine', attackRange: 6, counterAttack: true })
    expect(machine().ability?.kind).toBe('warMachine')
    expect(machine().ai?.tags).toContain('charger')
  })

  it('charges the nearest hero and fires twice', () => {
    const battle = makeTestBattle([makeHeroAt('a1', 1, 2, { hp: 60, maxHp: 60 }), makeHeroAt('a2', 0, 5, { hp: 60, maxHp: 60 }), machine()])
    const after = runEnemyPhase(battle, dice())
    const boss = findUnit(after, 'boss')!
    expect(distance(boss.tile, { x: 1, y: 2 })).toBeLessThan(distance({ x: 7, y: 2 }, { x: 1, y: 2 }))
    expect(after.scenes.filter((scene) => scene.actorId === 'boss')).toHaveLength(2)
  })
})

describe('Dr Warmachine’s fight-card effects', () => {
  const machine: EffectActor = { weapon: null, kind: 'dr_warmachine', attackRange: 6 }
  const hit = (unitId: string) => ({ unitId, change: 'hit' as const, amount: 8 })

  it('the gun fires a cannonball that flies to the target with a muzzle flash and bursts there', () => {
    const plan = planSceneEffect({ action: 'attacks', actorId: 'boss', results: [hit('a1')] }, machine, 350)!
    expect(plan).toMatchObject({ effect: 'cannon-shell', motion: 'travel', launch: 'muzzle-flash', burst: 'blast' })
  })

  it('the flamethrower is a jet of fire stretched out to every hero it burns', () => {
    const plan = planSceneEffect({ action: FLAME_ACTION, actorId: 'boss', results: [hit('a1'), hit('a2')] }, machine, 350)!
    expect(plan).toMatchObject({ effect: 'flame-jet', motion: 'beam' })
    expect(plan.targets.map((target) => target.unitId)).toEqual(['a1', 'a2'])
  })
})

describe('war machine edge cases', () => {
  it('isWarMachine is only true for the war machine ability', () => {
    expect(isWarMachine(machineAt(6, 2))).toBe(true)
    expect(isWarMachine(makeHeroAt('a1', 0, 0))).toBe(false)
    expect(isWarMachine(makeHeroAt('a1', 0, 0, { ability: { kind: 'poison' } }))).toBe(false)
  })

  it('the flamethrower never burns a fallen hero, a cart, or someone a diagonal step away', () => {
    const fallen = makeHeroAt('fallen', 5, 2, { hp: 0 })
    const cart = makeHeroAt('cart', 7, 2, { structure: 'cart' })
    const diagonal = makeHeroAt('diag', 5, 1)
    const battle = makeTestBattle([machineAt(6, 2), fallen, cart, diagonal])
    expect(flameTargets(battle, findUnit(battle, 'boss')!)).toEqual([])
  })

  it('with no planned target it fires at the nearest hero in reach', () => {
    const battle = makeTestBattle([machineAt(6, 2), makeHeroAt('far', 1, 2), makeHeroAt('near', 3, 2)])
    const after = warMachineVolley(battle, 'boss', null, dice(), false)
    expect(findUnit(after, 'near')!.hp).toBe(20 - 8 - 8)
    expect(findUnit(after, 'far')!.hp).toBe(20)
  })

  it('does nothing when nobody is in reach of its gun', () => {
    const shortGun = { ...machineAt(7, 5), attackRange: 2 }
    const battle = makeTestBattle([shortGun, makeHeroAt('a1', 0, 0)])
    expect(warMachineVolley(battle, 'boss', 'a1', dice(), false)).toBe(battle)
  })

  it('makes as many attacks as its ability says', () => {
    const triple = { ...machineAt(6, 2), ability: { kind: 'warMachine' as const, shots: 3 } }
    const battle = makeTestBattle([triple, makeHeroAt('a1', 1, 2, { hp: 60, maxHp: 60 })])
    expect(warMachineVolley(battle, 'boss', 'a1', dice(), false).scenes).toHaveLength(3)
  })
})
