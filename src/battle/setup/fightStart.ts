/**
 * How a fight starts: the "start" notes quest events leave on a battle
 * (battle.start), and what they mean. They only change the start of the fight:
 *
 * - ambush: the enemies move first (see createBattle in setup.ts).
 * - headstart: the enemies lose their first turn (see runEnemyPhase in enemyPhase.ts).
 *   An ambush and a head start together cancel each other out.
 * - slow: on the first enemy turn, enemies walk 1 tile less.
 * - shield: on the first enemy turn, the party takes half damage.
 */
import type { Battle } from '../battleState'

/** The first enemy turn's notes from quest events: walk 1 tile less, and the party takes half damage. */
export interface TurnNotes {
  slow: boolean
  shielded: boolean
}

/** A head start counts unless an ambush cancels it out. */
export const hasHeadStart = (battle: Battle): boolean => {
  return battle.start.includes('headstart') && !battle.start.includes('ambush')
}

/** An ambush lets the enemies move first, unless a head start cancels it out. */
export const startsWithAmbush = (battle: Battle): boolean => {
  return battle.start.includes('ambush') && !battle.start.includes('headstart')
}

/** The "slow" and "shield" notes for an enemy turn. Only the first enemy turn gets them; later ones get neither. */
export const turnNotesFor = (battle: Battle, isFirstEnemyTurn: boolean): TurnNotes => {
  return {
    slow: isFirstEnemyTurn && battle.start.includes('slow'),
    shielded: isFirstEnemyTurn && battle.start.includes('shield'),
  }
}
