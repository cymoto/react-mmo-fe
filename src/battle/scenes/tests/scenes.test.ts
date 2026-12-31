import { describe, expect, it } from 'vitest'
import { SeededDice } from '../../../core/random'
import { strike } from '../../attacks/strike'
import { runEnemyPhase } from '../../turns/enemyPhase'
import { answerParry, attackUnit, castSpell, castSpellAt } from '../../turns/playerTurn'
import { castAction, isSelfOnly, SCENES_KEPT, terrainAt, withChangesScene } from '../scenes'
import { withDamageTaken } from '../../hitPoints'
import { replaceUnit } from '../../battleState'
import { makeTestBattle } from '../../tests/testBattle'
import { makeTestUnit } from '../../tests/testUnit'

const hero = makeTestUnit({ id: 'a1', name: 'Mira', tile: { x: 0, y: 0 } })
const skeleton = makeTestUnit({ id: 'e1', side: 'enemy', name: 'Skeleton', tile: { x: 1, y: 0 }, resistance: 10 })
const dice = () => new SeededDice(3)

describe('fight scenes', () => {
  it('every normal attack adds a scene: who acts, what they do, the terrain under the target, and how it went', () => {
    const after = strike(makeTestBattle([hero, skeleton]), 'e1', 'a1', dice())
    const damage = 20 - after.units[0].hp
    expect(after.scenes).toEqual([{ id: 1, actorId: 'e1', action: 'attacks', terrain: 'plains', results: [{ unitId: 'a1', change: 'hit', amount: damage }] }])
    expect(after.nextSceneId).toBe(2)
  })

  it('a dodged attack is a scene too', () => {
    // Dodging is a roll (at most 50%), so try seeds until one dodges.
    const quick = { ...hero, agility: 30 }
    const results = [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => strike(makeTestBattle([quick, skeleton]), 'e1', 'a1', new SeededDice(seed)))
    const dodged = results.find((after) => after.log.includes('Mira dodges Skeleton.'))!
    expect(dodged.scenes[0].results).toEqual([{ unitId: 'a1', change: 'dodge', amount: 0 }])
  })

  it('a hero attacking an enemy adds a scene with the hero as the attacker', () => {
    const after = attackUnit(makeTestBattle([hero, skeleton]), 'a1', 'e1', dice())
    expect(after.scenes[0]).toMatchObject({ actorId: 'a1', results: [{ unitId: 'e1', change: 'hit' }] })
  })

  it('a Fireball shows everyone it hit together', () => {
    const mage = { ...hero, mp: 10, maxMp: 10, spellPower: 4, resistance: 10, spells: ['fireball' as const] }
    const two = [skeleton, { ...skeleton, id: 'e2', tile: { x: 3, y: 1 } }].map((unit) => ({ ...unit, tile: unit.id === 'e1' ? { x: 3, y: 0 } : unit.tile }))
    const after = castSpellAt(makeTestBattle([mage, ...two]), 'a1', 'fireball', { x: 3, y: 0 }, dice())
    expect(after.scenes[0].action).toBe('casts Fireball')
    expect(after.scenes[0].results.map((result) => [result.unitId, result.change])).toEqual([['e1', 'hit'], ['e2', 'hit']])
  })

  it('a heal and a Barrier show what they did to the ally', () => {
    const priest = { ...hero, divinity: 9, maxDivinity: 9, miraclePower: 2, spells: ['heal' as const, 'barrier' as const] }
    const hurt = makeTestUnit({ id: 'a2', name: 'Bram', hp: 5, tile: { x: 0, y: 1 } })
    const healed = castSpell(makeTestBattle([priest, hurt, { ...skeleton, tile: { x: 7, y: 5 } }]), 'a1', 'heal', 'a2', dice())
    expect(healed.scenes[0].results[0]).toMatchObject({ unitId: 'a2', change: 'heal' })
    const shielded = castSpell(makeTestBattle([priest, hurt, { ...skeleton, tile: { x: 7, y: 5 } }]), 'a1', 'barrier', 'a2', dice())
    expect(shielded.scenes[0].results).toEqual([{ unitId: 'a2', change: 'shield', amount: 0 }])
  })

  it('Determination shows the ally it steadied', () => {
    const priest = { ...hero, divinity: 9, maxDivinity: 9, spells: ['determination' as const] }
    const bram = makeTestUnit({ id: 'a2', name: 'Bram', tile: { x: 0, y: 1 } })
    const steadied = castSpell(makeTestBattle([priest, bram, { ...skeleton, tile: { x: 7, y: 5 } }]), 'a1', 'determination', 'a2', dice())
    expect(steadied.scenes[0].results).toEqual([{ unitId: 'a2', change: 'determination', amount: 0 }])
  })

  it('a wraith draining life shows every hero it drained', () => {
    const wraith = { ...skeleton, kind: 'wraith', ability: { kind: 'lifeDrain' as const, range: 3, amount: 2 } }
    const bram = makeTestUnit({ id: 'a2', name: 'Bram', tile: { x: 1, y: 1 } })
    const after = runEnemyPhase(makeTestBattle([hero, bram, wraith]), dice())
    const drain = after.scenes.find((scene) => scene.action === 'drains life')!
    expect(drain.actorId).toBe('e1')
    expect(drain.results.map((result) => result.unitId).sort()).toEqual(['a1', 'a2'])
  })

  it('a parried hit shows as the parry card, not as a second scene', () => {
    const guard = { ...hero, canParry: true }
    const paused = runEnemyPhase(makeTestBattle([guard, skeleton]), dice())
    expect(paused.parry).not.toBeNull()
    expect(paused.scenes).toEqual([])
    const missed = answerParry(paused, [], dice())
    expect(missed.scenes).toEqual([])
  })

  it('keeps only the last few scenes, so the save stays small', () => {
    let battle = makeTestBattle([{ ...hero, hp: 999, maxHp: 999 }, skeleton])
    for (let n = 0; n < SCENES_KEPT + 3; n++) battle = strike(battle, 'e1', 'a1', dice())
    expect(battle.scenes).toHaveLength(SCENES_KEPT)
    expect(battle.scenes[SCENES_KEPT - 1].id).toBe(SCENES_KEPT + 3)
  })

  it('names the terrain of a tile', () => {
    const map = { cols: 4, rows: 1, walls: [{ x: 1, y: 0 }], lakes: [{ x: 2, y: 0 }], forests: [{ x: 3, y: 0 }] }
    expect([0, 1, 2, 3].map((x) => terrainAt(map, { x, y: 0 }))).toEqual(['plains', 'mountain', 'lake', 'forest'])
  })

  it('calls every tile of a ship’s deck "deck" (boarding battles)', () => {
    const deck = { cols: 2, rows: 1, walls: [{ x: 1, y: 0 }], lakes: [], forests: [], deck: true }
    expect([0, 1].map((x) => terrainAt(deck, { x, y: 0 }))).toEqual(['deck', 'deck'])
  })
})

describe('isSelfOnly', () => {
  const heal = (unitId: string) => ({ unitId, change: 'heal' as const, amount: 5 })

  it('is true when the only one affected is the one acting, like a Heal cast on yourself', () => {
    expect(isSelfOnly({ actorId: 'a1', results: [heal('a1')] })).toBe(true)
  })

  it('is false when anyone else is affected, or nobody is', () => {
    expect(isSelfOnly({ actorId: 'a1', results: [heal('a2')] })).toBe(false)
    expect(isSelfOnly({ actorId: 'a1', results: [heal('a1'), heal('a2')] })).toBe(false)
    expect(isSelfOnly({ actorId: 'a1', results: [] })).toBe(false)
  })
})

describe('castAction', () => {
  it('is "casts" and the spell’s name, which the effects read back to pick an animation', () => {
    expect(castAction('Fireball')).toBe('casts Fireball')
  })
})

describe('Vairess’s Fae trick in any scene', () => {
  it('shows a hit her Fae trick turned into a dodge (a spell, a blast, poison) as a dodge that slipped away', () => {
    const vairess = makeTestUnit({ id: 'v', name: 'Vairess', tile: { x: 0, y: 1 }, hp: 3, faeTrickTurns: 4 })
    const before = makeTestBattle([vairess, skeleton])
    const after = replaceUnit(before, withDamageTaken(vairess, 10))
    const scened = withChangesScene(before, after, 'e1', 'blows up')
    expect(scened.scenes.at(-1)!.results).toEqual([{ unitId: 'v', change: 'dodge', amount: 0, slippedAway: true }])
  })
})
