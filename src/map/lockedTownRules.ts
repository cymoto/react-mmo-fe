/**
 * Locked towns refuse the player's actions (see townUnlocks.ts for which towns are locked).
 *
 * Instead of every rule checking for itself, the rule book (core/ruleBook.ts) wraps
 * each village rule in onlyInOpenVillage and each port rule in onlyWhilePortOpen.
 * A wrapper is a function that takes a rule and gives back a new rule: one that
 * checks the town is open first, and gives back the very same state if it isn't.
 */
import type { GameState } from '../core/gameState'
import { isPortOpen, isVillageOpen } from './townUnlocks'

/** A rule: the state and an action in, the state after it out (like Rule in core/ruleBook.ts). */
type RuleOf<A> = (state: GameState, action: A) => GameState

/** The rule, but only in an open village: an action naming a locked village (or none) changes nothing. */
export const onlyInOpenVillage = <A extends { village: string }>(rule: RuleOf<A>): RuleOf<A> => {
  return (state, action) => (isVillageOpen(state.map, String(action.village)) ? rule(state, action) : state)
}

/** The rule, but only once the port town is open: before that, the action changes nothing. */
export const onlyWhilePortOpen = <A>(rule: RuleOf<A>): RuleOf<A> => {
  return (state, action) => (isPortOpen(state.map) ? rule(state, action) : state)
}
