/**
 * Set battles: the written battles of a unique hero's quest (a 'battle' scene, see questTypes.ts).
 *
 * Unlike a usual quest's battle, nothing about who fights is rolled: the enemies are the ones the
 * scene lists, in that order. The map is rolled with the quest's own dice, and every unique
 * quest starts from the same seed, so the map is the same each time the quest is played.
 *
 * - The party stands on the left, as in a usual quest battle, with the HP it has left.
 *   The unique hero is among them, and you control them like any hero.
 * - The battle is lost if your own character falls, and also if the unique hero does:
 *   it's their story (a guess).
 * - The enemies stand on the right, named and made tougher or weaker as the scene says.
 * - No enemy is the quest's "boss" (the unit with id 'boss'), so winning never counts as a
 *   boss win that opens a town (see map/townUnlocks.ts).
 */
import type { UniqueHeroId } from '../../config/uniqueHeroes'
import type { GameState } from '../../core/gameState'
import { SeededDice } from '../../core/random'
import { addLog, startingBattle, type Battle } from '../../battle/battleState'
import { withPercents } from '../../battle/enemies/enemyUnits'
import type { Tile } from '../../battle/grid'
import { startsWithAmbush } from '../../battle/setup/fightStart'
import { partyUnitsOn, type PartySetup } from '../../battle/setup/setup'
import { minionsOnTiles, PARTY_TILES } from '../../battle/setup/startingTiles'
import { generateTerrain } from '../../battle/setup/terrain'
import { runEnemyPhase } from '../../battle/turns/enemyPhase'
import type { BattleUnit } from '../../battle/units'
import { findAdventurer, type Adventurer } from '../../heroes/adventurers'
import type { Supplies } from '../../map/resources'
import type { ActiveQuest } from '../../quests/activeQuest'
import { emptyNextFight } from '../../quests/story/context'
import type { BattleScene, SetEnemy } from './questTypes'

/**
 * Where the party starts: the usual quest battle's spots, plus one more, because a unique
 * hero's quest can take a full party, your own character and the unique hero on top
 * (MAX_PARTY + 2). The extra spot is in the back column, one row below the usual ninth.
 */
const lastUsualSpot = PARTY_TILES[PARTY_TILES.length - 1]
export const SET_BATTLE_PARTY_TILES: Tile[] = [...PARTY_TILES, { x: lastUsualSpot.x, y: lastUsualSpot.y + 5 }]

/** What a set battle needs: the party (as for any battle), the quest's dice and supplies, and whose quest it is. */
export interface SetBattleSetup extends PartySetup {
  dice: SeededDice
  supplies: Supplies
  /** The unique hero whose quest it is: their unit must survive too. */
  heroId: UniqueHeroId
}

/**
 * A new set battle, ready for its first turn: the map (rolled first, with the quest's dice),
 * the party, the scene's enemies, and after an ambush the enemies' first turn already played.
 */
export const createSetBattle = (setup: SetBattleSetup, scene: BattleScene, challengeRating: number): Battle => {
  const map = generateTerrain(setup.dice)
  const party = partyUnitsOn(setup, SET_BATTLE_PARTY_TILES).map((unit) => markHero(unit, setup.heroId))
  const units = [...party, ...setEnemies(scene.enemies, scene.challengeRating ?? challengeRating)]
  const battle = startingBattle({ map, units, start: scene.ambush ? ['ambush'] : [], supplies: setup.supplies })
  return startsWithAmbush(battle) ? runEnemyPhase(addLog(battle, 'Ambush! The enemies move first.'), setup.dice) : addLog(battle, 'Turn 1.')
}

/** The unique hero's unit must survive: if they fall, the battle (and the quest) is lost. Anyone else stays as they are. */
const markHero = (unit: BattleUnit, heroId: UniqueHeroId): BattleUnit => {
  return unit.uniqueHeroId === heroId ? { ...unit, mustSurvive: true } : unit
}

/** The scene's enemies on the enemy side's starting tiles ("e1", "e2"...), each with its own name and percents, if any. */
const setEnemies = (enemies: readonly SetEnemy[], challengeRating: number): BattleUnit[] => {
  const units = minionsOnTiles(
    enemies.map((enemy) => enemy.kind),
    challengeRating,
  )
  return units.map((unit, index) => asWritten(unit, enemies[index]))
}

/** One enemy as the scene wrote it: tougher or weaker by its percents, and with its own name if it has one. */
const asWritten = (unit: BattleUnit, enemy: SetEnemy): BattleUnit => {
  const scaled = enemy.hpPercent || enemy.attackPercent ? withPercents(unit, enemy.hpPercent ?? 0, enemy.attackPercent ?? 0) : unit
  return enemy.name ? { ...scaled, name: enemy.name } : scaled
}

/**
 * The quest at a set battle: the battle (with the quest's dice, whose moved-on seed is saved),
 * and the foe's name as the quest's villain, so the lines after it say "You beat the Rattlesnake Gang!"
 * (see battleOutcome in quests/battleStop.ts).
 */
export const withSetBattle = (quest: ActiveQuest, scene: BattleScene, state: GameState): ActiveQuest => {
  const dice = new SeededDice(quest.seed)
  const setup: SetBattleSetup = {
    party: partyOf(quest.party, state.adventurers),
    mustSurvive: state.playerHeroId,
    hp: quest.hp,
    statBonus: quest.statBonus,
    nextFight: emptyNextFight(),
    dice,
    supplies: quest.supplies,
    heroId: quest.unique!.heroId,
  }
  const battle = createSetBattle(setup, scene, quest.challengeRating)
  return { ...quest, villain: scene.foe, battle, outcome: null, seed: dice.seed }
}

/** The party's adventurers from the roster, in party order, skipping any id that isn't there. */
const partyOf = (party: readonly string[], roster: readonly Adventurer[]): Adventurer[] => {
  return party.map((id) => findAdventurer(roster, id)).filter((a): a is Adventurer => a !== undefined)
}
