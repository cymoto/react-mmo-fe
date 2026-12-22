/**
 * Setting up a battle when a quest reaches one.
 *
 * - The terrain (plains, mountains, lakes) is made with the quest's dice (see terrain.ts).
 * - The party stands on the left, with the HP they have left on the quest.
 *   Anyone who fell earlier in the quest stays out of the fight.
 * - The villain (as a boss) and their minions stand on the right. There is
 *   one more minion than there are adventurers, picked by the villain's tags.
 * - Quest events change the fight: "spawn"/"remove" add or take away minions,
 *   "boss" changes the boss's HP, and "ambush" lets the enemies go first.
 */
import type { Adventurer } from '../heroes/adventurers'
import type { SeededDice } from '../core/random'
import type { Stats } from '../heroes/stats'
import type { NextFight } from '../quests/story/context'
import { addLog, type Battle } from './battleState'
import { DEFAULT_MINIONS, isEnemyKind, MINIONS_BY_TAG } from './enemies'
import { runEnemyPhase } from './enemyPhase'
import type { Tile } from './grid'
import { generateTerrain } from './terrain'
import { bossUnit, enemyUnit, unitFromAdventurer } from './units'
import { emptySupplies, type Supplies } from '../map/resources'

/** Where adventurers start, in party order. */
const PARTY_TILES: Tile[] = [
  { x: 1, y: 1 },
  { x: 1, y: 4 },
  { x: 0, y: 2 },
  { x: 0, y: 3 },
]
const BOSS_TILE: Tile = { x: 7, y: 2 }
/** Where minions start, in order. A battle has at most this many minions. */
const MINION_TILES: Tile[] = [
  { x: 6, y: 1 },
  { x: 6, y: 4 },
  { x: 6, y: 2 },
  { x: 6, y: 3 },
  { x: 7, y: 0 },
  { x: 7, y: 5 },
  { x: 7, y: 1 },
  { x: 7, y: 4 },
  { x: 6, y: 0 },
  { x: 6, y: 5 },
  { x: 7, y: 3 },
]

export interface BattleSetup {
  /** The adventurers on the quest, in party order. */
  party: Adventurer[]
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
}

export function createBattle(setup: BattleSetup): Battle {
  const map = generateTerrain(setup.dice)
  const standing = setup.party.filter((adventurer) => (setup.hp[adventurer.id] ?? 0) > 0)
  const party = standing.map((adventurer, index) =>
    unitFromAdventurer(adventurer, setup.hp[adventurer.id], setup.statBonus[adventurer.id] ?? {}, PARTY_TILES[index]),
  )
  const lineup = enemyLineup(setup.villainTags[setup.villain] ?? [], standing.length, setup.nextFight.enemies)
  const minions = lineup.slice(0, MINION_TILES.length).map((kind, index) => enemyUnit(kind, `e${index + 1}`, MINION_TILES[index]))
  const boss = bossUnit(setup.villain, standing.length, setup.nextFight.bossPercent, BOSS_TILE)

  const battle: Battle = {
    map,
    units: [...party, boss, ...minions],
    turn: 1,
    result: 'fighting',
    start: [...setup.nextFight.start],
    enemyPhasesDone: 0,
    parry: null,
    log: [],
    scenes: [],
    nextSceneId: 1,
    ice: [],
    supplies: setup.supplies ?? emptySupplies(),
  }
  return startsWithAmbush(battle) ? runEnemyPhase(addLog(battle, 'Ambush! The enemies move first.'), setup.dice) : addLog(battle, 'Turn 1.')
}

/** An ambush lets the enemies move first, unless a head start cancels it out. */
function startsWithAmbush(battle: Battle): boolean {
  return battle.start.includes('ambush') && !battle.start.includes('headstart')
}

/**
 * Which minions fight, as a list of enemy kinds: one more than the party's
 * size, from the villain's most specific tag, then changed by quest events. `changes` is
 * like { bone_hound: 2, skeleton: -1 }. Unknown kinds are skipped.
 */
export function enemyLineup(villainTags: readonly string[], partySize: number, changes: Record<string, number>): string[] {
  // The last tag with a list wins: tags go from general ("undead") to specific ("sea").
  const pool = [...villainTags].reverse().map((tag) => MINIONS_BY_TAG[tag]).find((list) => list) ?? DEFAULT_MINIONS
  let lineup = Array.from({ length: partySize + 1 }, (_, index) => pool[index % pool.length])
  for (const [kind, count] of Object.entries(changes)) {
    if (!isEnemyKind(kind)) continue
    lineup = count >= 0 ? [...lineup, ...Array(count).fill(kind)] : removeSome(lineup, kind, -count)
  }
  return lineup
}

/** The list with up to `count` of `kind` taken out, starting from the front. */
function removeSome(lineup: string[], kind: string, count: number): string[] {
  let left = count
  return lineup.filter((item) => {
    if (item === kind && left > 0) {
      left--
      return false
    }
    return true
  })
}
