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
 */
import type { Adventurer } from '../../heroes/adventurers'
import type { SeededDice } from '../../core/random'
import { STAT_NAMES, type Stats } from '../../heroes/stats'
import type { NextFight } from '../../quests/story/context'
import { addLog, startingBattle, type Battle } from '../battleState'
import { DEFAULT_MINIONS, isEnemyKind, MINIONS_BY_TAG } from '../enemies/enemies'
import { runEnemyPhase } from '../turns/enemyPhase'
import { startsWithAmbush } from './fightStart'
import type { Tile } from '../grid'
import { generateTerrain, MAP_COLS, MAP_ROWS } from './terrain'
import { bossUnit, enemyUnit, withPercents } from '../enemies/enemyUnits'
import { unitFromAdventurer } from '../party/adventurerUnit'
import type { BattleUnit } from '../units'
import { emptySupplies, type Supplies } from '../../map/resources'

/**
 * The starting spots were laid out for a 6-row grid (rows 0 to 5). On a taller
 * grid they're moved down by this many rows, so both sides start across the middle.
 */
const ROW_SHIFT = Math.floor((MAP_ROWS - 6) / 2)

/** A starting spot: `y` is its row on the old 6-row layout, moved down to the middle of the grid. */
function spot(x: number, y: number): Tile {
  return { x, y: y + ROW_SHIFT }
}

/**
 * Where adventurers start, in party order: one spot for each of the MAX_PARTY
 * (8) members. The first four stand in the front column (x 1), the next four
 * just behind them (x 0), all on the four middle rows. (The Info tab's battle
 * playground uses these too.)
 */
const PARTY_FRONT_COLUMN = 1
const PARTY_BACK_COLUMN = 0
export const PARTY_TILES: Tile[] = [
  spot(PARTY_FRONT_COLUMN, 1),
  spot(PARTY_FRONT_COLUMN, 4),
  spot(PARTY_FRONT_COLUMN, 2),
  spot(PARTY_FRONT_COLUMN, 3),
  spot(PARTY_BACK_COLUMN, 2),
  spot(PARTY_BACK_COLUMN, 3),
  spot(PARTY_BACK_COLUMN, 1),
  spot(PARTY_BACK_COLUMN, 4),
]
/** The enemies' two starting columns: the last column (the boss and some minions) and the one before it. */
const BACK_COLUMN = MAP_COLS - 1
const FRONT_COLUMN = MAP_COLS - 2
/** Where the boss starts. */
export const BOSS_TILE: Tile = spot(BACK_COLUMN, 2)
/**
 * Where minions start, in order. A battle has at most this many minions (15):
 * enough for a full party of 8's nine minions plus a few that quest events add.
 * The last four are one row above and below the old 6-row layout (rows -1 and 6),
 * which still sit inside the 16-row grid.
 */
const MINION_TILES: Tile[] = [
  spot(FRONT_COLUMN, 1),
  spot(FRONT_COLUMN, 4),
  spot(FRONT_COLUMN, 2),
  spot(FRONT_COLUMN, 3),
  spot(BACK_COLUMN, 0),
  spot(BACK_COLUMN, 5),
  spot(BACK_COLUMN, 1),
  spot(BACK_COLUMN, 4),
  spot(FRONT_COLUMN, 0),
  spot(FRONT_COLUMN, 5),
  spot(BACK_COLUMN, 3),
  spot(FRONT_COLUMN, -1),
  spot(FRONT_COLUMN, 6),
  spot(BACK_COLUMN, -1),
  spot(BACK_COLUMN, 6),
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
  /** The quest's challenge rating: how tough the enemies are (see challengeRating.ts). Left out, CR 1. */
  challengeRating?: number
}

/**
 * A new battle, ready for its first turn: the terrain, everyone in their places,
 * and (after an ambush) the enemies' first turn already played.
 * The terrain is rolled first, so the same quest dice always give the same map.
 */
export function createBattle(setup: BattleSetup): Battle {
  const map = generateTerrain(setup.dice)
  const standing = standingAdventurers(setup)
  const units = [...partyUnits(setup, standing), bossFor(setup, standing.length), ...minionUnits(setup, standing.length)]
  const battle = startingBattle({ map, units, start: setup.nextFight.start, supplies: setup.supplies ?? emptySupplies() })
  return startsWithAmbush(battle) ? openWithAmbush(battle, setup.dice) : addLog(battle, 'Turn 1.')
}

/** An ambush: the enemies take the first turn before the party can do anything. */
function openWithAmbush(battle: Battle, dice: SeededDice): Battle {
  return runEnemyPhase(addLog(battle, 'Ambush! The enemies move first.'), dice)
}

/** The adventurers who still have HP on the quest, in party order. */
function standingAdventurers(setup: BattleSetup): Adventurer[] {
  return setup.party.filter((adventurer) => (setup.hp[adventurer.id] ?? 0) > 0)
}

/** The standing adventurers as units on their starting tiles, with their quest HP and this fight's stat changes. */
function partyUnits(setup: BattleSetup, standing: Adventurer[]): BattleUnit[] {
  return standing.map((adventurer, index) =>
    unitFromAdventurer(adventurer, setup.hp[adventurer.id], fightBonus(setup, adventurer.id), PARTY_TILES[index]),
  )
}

/** The villain as a boss, sized to the party. */
function bossFor(setup: BattleSetup, partySize: number): BattleUnit {
  return bossUnit(setup.villain, partySize, setup.nextFight.bossPercent, BOSS_TILE, setup.challengeRating)
}

/**
 * The minions on their starting tiles ("e1", "e2"...), at the quest's challenge rating,
 * then made tougher or weaker by quest events. Extra ones past the last tile stay home.
 */
function minionUnits(setup: BattleSetup, partySize: number): BattleUnit[] {
  const { nextFight } = setup
  const lineup = enemyLineup(setup.villainTags[setup.villain] ?? [], partySize, nextFight.enemies)
  return minionsOnTiles(lineup, setup.challengeRating).map((minion) => withPercents(minion, nextFight.enemyHp, nextFight.enemyAttack))
}

/**
 * These enemy kinds as minions on the minions' starting tiles ("e1", "e2"...), at this
 * challenge rating. Extra ones past the last tile stay home. (The battle playground uses it too.)
 */
export function minionsOnTiles(kinds: readonly string[], challengeRating?: number): BattleUnit[] {
  return kinds.slice(0, MINION_TILES.length).map((kind, index) => enemyUnit(kind, `e${index + 1}`, MINION_TILES[index], challengeRating))
}

/** A hero's stat changes for this fight: the quest's changes plus the next-battle buffs. */
function fightBonus(setup: BattleSetup, id: string): Partial<Stats> {
  const quest = setup.statBonus[id] ?? {}
  const buff = setup.nextFight.buffs[id] ?? {}
  const total: Partial<Stats> = { ...quest }
  for (const stat of STAT_NAMES) if (buff[stat]) total[stat] = (total[stat] ?? 0) + buff[stat]!
  return total
}

// ---------------------------------------------------------------------------
// Which minions fight
// ---------------------------------------------------------------------------

/**
 * Which minions fight, as a list of enemy kinds: one more than the party's
 * size, from the villain's most specific tag, then changed by quest events. `changes` is
 * like { bone_hound: 2, skeleton: -1 }. Unknown kinds are skipped.
 *
 * Extra enemies are added first, then fewer are taken away: that kind first
 * (from the front), and if there aren't enough of that kind, other minions
 * from the back. So "2 fewer enemies" always means 2 fewer, whatever the villain brings.
 */
export function enemyLineup(villainTags: readonly string[], partySize: number, changes: Record<string, number>): string[] {
  const known = Object.entries(changes).filter(([kind]) => isEnemyKind(kind))
  let lineup = startingLineup(minionPool(villainTags), partySize + 1)
  for (const [kind, count] of known) if (count > 0) lineup = [...lineup, ...Array(count).fill(kind)]
  for (const [kind, count] of known) if (count < 0) lineup = removeMinions(lineup, kind, -count)
  return lineup
}

/** The minion kinds a villain brings: the list for their last (most specific) tag that has one, or the default undead. */
function minionPool(villainTags: readonly string[]): string[] {
  // Tags go from general ("undead") to specific ("sea"), so look from the end.
  return [...villainTags].reverse().map((tag) => MINIONS_BY_TAG[tag]).find((list) => list) ?? DEFAULT_MINIONS
}

/** `count` minions taken from the pool in order, going round again from the start if the pool runs out. */
function startingLineup(pool: readonly string[], count: number): string[] {
  return Array.from({ length: count }, (_, index) => pool[index % pool.length])
}

/** The list with `count` minions taken out: `kind` first, from the front, then any others from the back. */
function removeMinions(lineup: string[], kind: string, count: number): string[] {
  let stillToRemove = count
  const withoutKind = lineup.filter((item) => {
    if (item === kind && stillToRemove > 0) {
      stillToRemove--
      return false
    }
    return true
  })
  // Not enough of that kind: take the rest from the back.
  return withoutKind.slice(0, Math.max(0, withoutKind.length - stillToRemove))
}
