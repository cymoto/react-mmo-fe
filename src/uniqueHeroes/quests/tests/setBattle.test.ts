import { describe, expect, it } from 'vitest'
import { SeededDice } from '../../../core/random'
import { ENEMIES } from '../../../config/enemies'
import { emptySupplies } from '../../../map/resources'
import { emptyNextFight } from '../../../quests/story/context'
import { mira, rook } from '../../../quests/tests/testQuest'
import { newUniqueAdventurer } from '../../uniqueHeroes'
import { createSetBattle, SET_BATTLE_PARTY_TILES, type SetBattleSetup } from '../setBattle'
import type { BattleScene } from '../questTypes'

const noelani = newUniqueAdventurer('noelani')
const scene: BattleScene = { kind: 'battle', foe: 'the gang', enemies: [{ kind: 'bandit', name: 'Bob', hpPercent: 100 }, { kind: 'bandit_archer' }], next: null }

const setupFor = (seed = 1): SetBattleSetup => ({
  party: [rook, noelani, mira],
  mustSurvive: rook.id,
  hp: { [rook.id]: 20, noelani: 18, [mira.id]: 15 },
  statBonus: {},
  nextFight: emptyNextFight(),
  dice: new SeededDice(seed),
  supplies: emptySupplies(),
  heroId: 'noelani',
})

describe('createSetBattle', () => {
  it('puts the party on the left with their HP, and her unit carries her id', () => {
    const battle = createSetBattle(setupFor(), scene, 1)
    const party = battle.units.filter((unit) => unit.side === 'party')
    expect(party.map((unit) => unit.id)).toEqual([rook.id, 'noelani', mira.id])
    expect(party.map((unit) => unit.hp)).toEqual([20, 18, 15])
    expect(party.find((unit) => unit.id === 'noelani')!.uniqueHeroId).toBe('noelani')
  })

  it('loses the battle if your own character or she falls (both must survive), nobody else', () => {
    const party = createSetBattle(setupFor(), scene, 1).units.filter((unit) => unit.side === 'party')
    expect(party.map((unit) => unit.mustSurvive ?? false)).toEqual([true, true, false])
  })

  it('fights the scene’s enemies in order, named and scaled as written, with no boss', () => {
    const enemies = createSetBattle(setupFor(), scene, 1).units.filter((unit) => unit.side === 'enemy')
    expect(enemies.map((unit) => unit.name)).toEqual(['Bob', ENEMIES.bandit_archer.name])
    expect(enemies[0].maxHp).toBe(ENEMIES.bandit.hp * 2)
    expect(enemies.map((unit) => unit.id)).not.toContain('boss')
  })

  it('rolls the same map from the same seed, so the battle is the same each try', () => {
    expect(createSetBattle(setupFor(5), scene, 1).map).toEqual(createSetBattle(setupFor(5), scene, 1).map)
  })

  it('lets the enemies move first in an ambush', () => {
    const battle = createSetBattle(setupFor(), { ...scene, ambush: true }, 1)
    expect(battle.log[0]).toContain('Ambush')
  })

  it('has a spot for a full party plus you and her', () => {
    expect(SET_BATTLE_PARTY_TILES.length).toBe(10)
    expect(new Set(SET_BATTLE_PARTY_TILES.map((tile) => `${tile.x},${tile.y}`)).size).toBe(10)
  })
})
