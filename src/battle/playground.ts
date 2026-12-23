/**
 * The battle playground on the Info tab: a practice garrison battle set up
 * by hand (which map, which troops, which enemies), so the player can try
 * the garrison battles out. Nothing it does touches the saved game: the
 * screen keeps the playground's battle and dice to itself, and throws them
 * away when it's done.
 *
 * It uses the very same setups as the real fights (fightSetups.ts) and the
 * same battle commands, so it plays exactly like one.
 */
import { DEFAULT_CHALLENGE_RATING } from '../config/challengeRating'
import type { TroopCounts } from '../config/troops'
import { SeededDice } from '../core/random'
import type { Battle } from './battleState'
import { createAmbushBattle, createDefenseBattle, type FightSetup } from './fightSetups'

/** Which garrison battle map to play on: the ambushed convoy or the walled village gate. */
export type PlaygroundMap = 'ambush' | 'defense'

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
}

/** A playground battle and its dice (the seed the next roll starts from). */
export interface Playground {
  battle: Battle
  seed: number
}

/** Sets the playground's battle up from what was picked, rolled with dice starting at `seed`. */
export function createPlaygroundBattle(setup: PlaygroundSetup, seed: number): Playground {
  const dice = new SeededDice(seed)
  const fightSetup: FightSetup = {
    troops: setup.troops,
    garrisonLevel: setup.garrisonLevel,
    // Strength only picks enemies when they aren't picked by hand, so 1 is fine here.
    strength: 1,
    enemies: setup.enemies,
    challengeRating: setup.challengeRating || DEFAULT_CHALLENGE_RATING,
    dice,
  }
  const battle = setup.map === 'ambush' ? createAmbushBattle(fightSetup) : createDefenseBattle(fightSetup)
  return { battle, seed: dice.seed }
}

/**
 * Runs one battle command (see core/battleCommands.ts) on the playground's
 * battle. The same playground comes back if the battle is over or the
 * command changed nothing.
 */
export function runPlaygroundCommand(playground: Playground, command: (battle: Battle, dice: SeededDice) => Battle): Playground {
  if (playground.battle.result !== 'fighting') return playground
  const dice = new SeededDice(playground.seed)
  const battle = command(playground.battle, dice)
  if (battle === playground.battle) return playground
  return { battle, seed: dice.seed }
}
