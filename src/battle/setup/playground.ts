/**
 * The battle playground on the Info tab: a practice battle set up by hand
 * (which map, which troops and heroes, which enemies), so the player can try
 * any battle out. Nothing it does touches the saved game: the screen keeps
 * the playground's battle and dice to itself, and throws them away when it's done.
 *
 * It uses the very same setups as the real fights (fightSetups.ts for the
 * garrison maps, setup.ts and terrain.ts for a regular quest battle) and the
 * same battle commands, so it plays exactly like one.
 */
import { DEFAULT_CHALLENGE_RATING } from '../../config/challengeRating'
import { fightSupplies } from '../../config/fights'
import { isEnemyKind } from '../../config/enemies'
import type { TroopCounts } from '../../config/troops'
import { SPAWN_COLUMNS } from '../../config/terrain'
import { SeededDice } from '../../core/random'
import type { Adventurer } from '../../heroes/adventurers'
import { heroMaxHp } from '../../gear/gear'
import { addLog, startingBattle, unitAt, withResult, type Battle } from '../battleState'
import { ambushStartTiles } from '../garrison/ambushMap'
import { tilesNearestTo } from '../garrison/mapTiles'
import { gateTiles, insideTiles } from '../garrison/villageMap'
import { createAmbushBattle, createDefenseBattle, type FightSetup } from '../garrison/fightSetups'
import { everyTile, isBlocked, sameTile, type BattleMap, type Tile } from '../grid'
import { BOSS_TILE, minionsOnTiles, PARTY_TILES } from './startingTiles'
import { generateTerrain } from './terrain'
import { inListOrder, placeTroops } from '../garrison/troopPlacement'
import { bossUnit } from '../enemies/enemyUnits'
import { unitFromAdventurer } from '../party/adventurerUnit'
import type { BattleUnit } from '../units'

/** Which map to play on: the ambushed convoy, the walled village gate, or a regular quest battle (random terrain). */
export type PlaygroundMap = 'ambush' | 'defense' | 'quest'

/** Everything the player picks before pressing Play. */
export interface PlaygroundSetup {
  map: PlaygroundMap
  troops: TroopCounts
  /** The enemy kinds that come, in order (like "bandit_brute"). */
  enemies: readonly string[]
  /** The garrison level the troops are from: higher makes them stronger. */
  garrisonLevel: number
  /** How tough the enemies are (1 is normal). */
  challengeRating: number
  /** Heroes on your side: made up in the form, or copies of your own hired adventurers. They fight at full HP. Left out, none. */
  heroes?: readonly Adventurer[]
  /** A quest villain to fight as a boss (like "the Bone Abbot"), or null. Only the regular quest battle has one. Left out, none. */
  boss?: string | null
}

/** A playground battle and its dice (the seed the next roll starts from). */
export interface Playground {
  battle: Battle
  seed: number
}

/** Sets the playground's battle up from what was picked, rolled with dice starting at `seed`. */
export const createPlaygroundBattle = (setup: PlaygroundSetup, seed: number): Playground => {
  const dice = new SeededDice(seed)
  return { battle: battleOn(setup, dice), seed: dice.seed }
}

/** The heroes picked (none if the setup leaves them out). */
export const heroesOf = (setup: PlaygroundSetup): readonly Adventurer[] => {
  return setup.heroes ?? []
}

/** The battle for the picked map. */
const battleOn = (setup: PlaygroundSetup, dice: SeededDice): Battle => {
  if (setup.map === 'quest') return createQuestPlayground(setup, dice)
  if (setup.map === 'ambush') return createAmbushPlayground(setup, dice)
  return createDefensePlayground(setup, dice)
}

/** The ambushed convoy, with any heroes on the free tiles round the carts (nearest the ring first). */
const createAmbushPlayground = (setup: PlaygroundSetup, dice: SeededDice): Battle => {
  const battle = createAmbushBattle(garrisonFightSetup(setup, dice))
  return withHeroesJoining(battle, heroesOf(setup), ambushStartTiles(battle.map))
}

/** The village gate, with any heroes on the free tiles inside the wall (nearest the gate first). */
const createDefensePlayground = (setup: PlaygroundSetup, dice: SeededDice): Battle => {
  const battle = createDefenseBattle(garrisonFightSetup(setup, dice))
  return withHeroesJoining(battle, heroesOf(setup), tilesNearestTo(insideTiles(battle.map), gateTiles()[0]))
}

/** What the garrison fights (fightSetups.ts) need to know, from what was picked. */
const garrisonFightSetup = (setup: PlaygroundSetup, dice: SeededDice): FightSetup => {
  return {
    troops: setup.troops,
    garrisonLevel: setup.garrisonLevel,
    // Strength only picks enemies when they aren't picked by hand, so 1 is fine here.
    strength: 1,
    enemies: setup.enemies,
    challengeRating: challengeRatingOf(setup),
    dice,
  }
}

/** The enemies' challenge rating (1 if it's missing). */
const challengeRatingOf = (setup: PlaygroundSetup): number => {
  return setup.challengeRating || DEFAULT_CHALLENGE_RATING
}

// ---------------------------------------------------------------------------
// Heroes
// ---------------------------------------------------------------------------

/** A hero as a battle unit at full HP, built just like a real quest's (unitFromAdventurer), but with no items: the playground gets no potions (n). */
const heroUnit = (adventurer: Adventurer, tile: Tile): BattleUnit => {
  return unitFromAdventurer({ ...adventurer, items: {} }, heroMaxHp(adventurer), {}, tile)
}

/** The heroes on the first of these tiles, in order. Heroes past the last tile stay out. */
const heroesOn = (heroes: readonly Adventurer[], tiles: readonly Tile[]): BattleUnit[] => {
  return heroes.slice(0, tiles.length).map((adventurer, index) => heroUnit(adventurer, tiles[index]))
}

/**
 * A garrison battle with the heroes added on the free tiles of `tiles` (best first), after the troops
 * have taken theirs. Who's winning is checked again, since heroes alone (no troops) can fight too.
 */
const withHeroesJoining = (battle: Battle, heroes: readonly Adventurer[], tiles: readonly Tile[]): Battle => {
  if (heroes.length === 0) return battle
  const free = tiles.filter((tile) => !unitAt(battle, tile) && !isBlocked(battle.map, tile))
  const units = [...battle.units, ...heroesOn(heroes, free)]
  return withResult({ ...battle, units, result: 'fighting' })
}

// ---------------------------------------------------------------------------
// A regular quest battle
// ---------------------------------------------------------------------------

/**
 * A regular quest battle: the quest's random terrain (terrain.ts), the heroes on the
 * party's starting tiles on the left and then the troops beside them, and the enemies
 * (and the boss, if one was picked) on the right, on the same tiles a quest uses (startingTiles.ts).
 * It brings plenty of supplies, like a garrison fight, so nobody runs out.
 */
const createQuestPlayground = (setup: PlaygroundSetup, dice: SeededDice): Battle => {
  const map = generateTerrain(dice)
  const tiles = leftSideTiles(map)
  const heroes = heroesOn(heroesOf(setup), tiles)
  const troops = placeTroops(setup.troops, setup.garrisonLevel, tiles.slice(heroes.length), inListOrder).units
  const party = [...heroes, ...troops]
  const enemies = [...bossFor(setup, party.length), ...minionsOnTiles(setup.enemies.filter(isEnemyKind), challengeRatingOf(setup))]
  const battle = startingBattle({ map, units: [...party, ...enemies], start: [], supplies: fightSupplies() })
  return withResult(addLog(battle, 'Turn 1.'))
}

/** The picked villain as a boss sized to your side, or nobody. */
const bossFor = (setup: PlaygroundSetup, partySize: number): BattleUnit[] => {
  if (!setup.boss) return []
  return [bossUnit(setup.boss, partySize, 0, BOSS_TILE, challengeRatingOf(setup))]
}

/**
 * Every tile in the party's starting columns on the left: the quest's party tiles
 * first, then the rest, nearest the front middle first.
 */
const leftSideTiles = (map: BattleMap): Tile[] => {
  const frontMiddle = { x: SPAWN_COLUMNS - 1, y: (map.rows - 1) / 2 }
  const rest = everyTile(map).filter((tile) => tile.x < SPAWN_COLUMNS && !PARTY_TILES.some((taken) => sameTile(taken, tile)))
  return [...PARTY_TILES, ...tilesNearestTo(rest, frontMiddle)]
}

/**
 * Runs one battle command (see core/battleCommands.ts) on the playground's
 * battle. The same playground comes back if the battle is over or the
 * command changed nothing.
 */
export const runPlaygroundCommand = (playground: Playground, command: (battle: Battle, dice: SeededDice) => Battle): Playground => {
  if (playground.battle.result !== 'fighting') return playground
  const dice = new SeededDice(playground.seed)
  const battle = command(playground.battle, dice)
  if (battle === playground.battle) return playground
  return { battle, seed: dice.seed }
}
