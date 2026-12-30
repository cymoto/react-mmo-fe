/**
 * Setting up a battle when a quest reaches one.
 *
 * - The terrain (plains, mountains, lakes) is made with the quest's dice (see terrain.ts).
 * - The party stands on the left, with the HP they have left on the quest.
 *   Anyone who fell earlier in the quest stays out of the fight.
 * - The villain (as a boss) and their minions stand on the right. There is
 *   one more minion than there are adventurers, picked by the villain's tags.
 *   Their stats come from the quest's challenge rating (CR, see challengeRating.ts).
 * - Quest events change the fight (see quests/story/consequences/battleConsequences.ts):
 *   "spawn"/"remove" add or take away minions, "enemyHp"/"enemyAttack" make every
 *   minion tougher or weaker, "boss" changes the boss's HP, "buffNextBattle"
 *   changes a hero's stats for this fight only, and "ambush" lets the enemies go first.
 *
 * Where everyone starts is in startingTiles.ts, and which minions fight in enemyLineup.ts.
 */
import type { Adventurer } from '../../heroes/adventurers'
import type { SeededDice } from '../../core/random'
import { STAT_NAMES, type Stats } from '../../heroes/stats'
import type { NextFight } from '../../quests/story/context'
import { addLog, startingBattle, type Battle } from '../battleState'
import { runEnemyPhase } from '../turns/enemyPhase'
import { startsWithAmbush } from './fightStart'
import { generateTerrain } from './terrain'
import { bossUnit, withPercents } from '../enemies/enemyUnits'
import { unitFromAdventurer } from '../party/adventurerUnit'
import type { BattleUnit } from '../units'
import type { Tile } from '../grid'
import { emptySupplies, type Supplies } from '../../map/resources'
import { BOSS_TILE, minionsOnTiles, PARTY_TILES } from './startingTiles'
import { enemyLineup } from './enemyLineup'

export interface BattleSetup {
  /** The adventurers on the quest, in party order. */
  party: Adventurer[]
  /** The id of a hero whose fall loses the battle (the player's own character), or null/left out for none. */
  mustSurvive?: string | null
  /** Their HP on the quest, by id. */
  hp: Record<string, number>
  /** Stat changes quest events gave them, by id. */
  statBonus: Record<string, Partial<Stats>>
  villain: string
  /** Each villain's tags, from pieces.json. */
  villainTags: Record<string, string[]>
  /** What quest events said about this fight. */
  nextFight: NextFight
  dice: SeededDice
  /** The supplies the party brought on the quest. Left out, they bring none. */
  supplies?: Supplies
  /** The quest's challenge rating: how tough the enemies are (see challengeRating.ts). Left out, CR 1. */
  challengeRating?: number
}

/**
 * A new battle, ready for its first turn: the terrain, everyone in their places,
 * and (after an ambush) the enemies' first turn already played.
 * The terrain is rolled first, so the same quest dice always give the same map.
 */
export const createBattle = (setup: BattleSetup): Battle => {
  const map = generateTerrain(setup.dice)
  const standing = standingAdventurers(setup)
  const units = [...partyUnitsOn(setup, PARTY_TILES), bossFor(setup, standing.length), ...minionUnits(setup, standing.length)]
  const battle = startingBattle({ map, units, start: setup.nextFight.start, supplies: setup.supplies ?? emptySupplies() })
  return startsWithAmbush(battle) ? openWithAmbush(battle, setup.dice) : addLog(battle, 'Turn 1.')
}

/** An ambush: the enemies take the first turn before the party can do anything. */
const openWithAmbush = (battle: Battle, dice: SeededDice): Battle => {
  return runEnemyPhase(addLog(battle, 'Ambush! The enemies move first.'), dice)
}

/** What putting the party on the board needs from the setup (an aid quest's convoy battle uses it too). */
export type PartySetup = Pick<BattleSetup, 'party' | 'mustSurvive' | 'hp' | 'statBonus' | 'nextFight'>

/** The adventurers who still have HP on the quest, in party order. */
const standingAdventurers = (setup: PartySetup): Adventurer[] => {
  return setup.party.filter((adventurer) => (setup.hp[adventurer.id] ?? 0) > 0)
}

/**
 * The standing adventurers as units on these tiles, in party order, with their quest HP and this
 * fight's stat changes. The one who must survive (if any) is marked, so their fall loses the battle.
 * Anyone past the last tile stays out.
 */
export const partyUnitsOn = (setup: PartySetup, tiles: readonly Tile[]): BattleUnit[] => {
  return standingAdventurers(setup)
    .slice(0, tiles.length)
    .map((adventurer, index) => {
      const unit = unitFromAdventurer(adventurer, setup.hp[adventurer.id], fightBonus(setup, adventurer.id), tiles[index])
      return adventurer.id === setup.mustSurvive ? { ...unit, mustSurvive: true } : unit
    })
}

/** The villain as a boss, sized to the party. */
const bossFor = (setup: BattleSetup, partySize: number): BattleUnit => {
  return bossUnit(setup.villain, partySize, setup.nextFight.bossPercent, BOSS_TILE, setup.challengeRating)
}

/**
 * The minions on their starting tiles ("e1", "e2"...), at the quest's challenge rating,
 * then made tougher or weaker by quest events. Extra ones past the last tile stay home.
 */
const minionUnits = (setup: BattleSetup, partySize: number): BattleUnit[] => {
  const { nextFight } = setup
  const lineup = enemyLineup(setup.villainTags[setup.villain] ?? [], partySize, nextFight.enemies)
  return minionsOnTiles(lineup, setup.challengeRating).map((minion) => withPercents(minion, nextFight.enemyHp, nextFight.enemyAttack))
}

/** A hero's stat changes for this fight: the quest's changes plus the next-battle buffs. */
const fightBonus = (setup: PartySetup, id: string): Partial<Stats> => {
  const quest = setup.statBonus[id] ?? {}
  const buff = setup.nextFight.buffs[id] ?? {}
  const total: Partial<Stats> = { ...quest }
  for (const stat of STAT_NAMES) if (buff[stat]) total[stat] = (total[stat] ?? 0) + buff[stat]!
  return total
}
