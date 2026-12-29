/**
 * "Who's who?": the small questions the AI asks about the units in a battle.
 * Who is still standing on each side, which of the players' units are carts
 * or doors rather than people, who fights from a distance, and who a
 * guardian looks after. Nothing here measures distances: steps.ts does that.
 */
import { livingFighters, livingUnits, type Battle } from '../../battleState'
import { isCart, isDoor } from '../../board/structures'
import type { BattleUnit } from '../../units'
import { hasTag } from '../brain'

/**
 * The adventurers (or troops) still standing: the units human players control.
 * A convoy's cart and a village's doors are on the players' side too, but
 * they aren't people, so they're left out here (see livingCarts and livingDoors).
 */
export const livingPlayers = (battle: Battle): BattleUnit[] => {
  return livingFighters(battle)
}

/** A convoy's carts that are still in one piece (none outside an ambush). Enemies go for them first (see targeting.ts). */
export const livingCarts = (battle: Battle): BattleUnit[] => {
  return livingUnits(battle, 'party').filter(isCart)
}

/** A village's gate doors still standing. Enemies break them when they can't reach anyone (see targeting.ts). */
export const livingDoors = (battle: Battle): BattleUnit[] => {
  return livingUnits(battle, 'party').filter(isDoor)
}

/**
 * What an enemy most wants to hit: the convoy's cart (if there is one),
 * then the adventurers. Gate doors aren't here: an enemy only goes for a
 * door when it can't get at any of these (see targeting.ts).
 */
export const livingCartsAndPlayers = (battle: Battle): BattleUnit[] => {
  return [...livingCarts(battle), ...livingPlayers(battle)]
}

/** The living units on the same side as `unit`, not counting itself. */
export const livingAllies = (battle: Battle, unit: BattleUnit): BattleUnit[] => {
  return livingUnits(battle, unit.side).filter((other) => other.id !== unit.id)
}

/** True for a unit that hits from further than the tile next to it: archers, riflemen, mages. */
export const isRanged = (unit: BattleUnit): boolean => {
  return unit.attackRange >= 2
}

/**
 * The allies a guardian protects: anyone on its side tagged "vulnerable",
 * plus anyone who fights from a distance (archers, riflemen, mages), since
 * they're frail up close (unless they're guardians themselves). The
 * guardian never counts itself.
 */
export const protectedAllies = (battle: Battle, unit: BattleUnit): BattleUnit[] => {
  return livingAllies(battle, unit).filter((ally) => hasTag(ally, 'vulnerable') || isRangedNonGuardian(ally))
}

/** A ranged ally that isn't a guardian itself (a ranged guardian looks after itself). */
const isRangedNonGuardian = (ally: BattleUnit): boolean => {
  return isRanged(ally) && !hasTag(ally, 'guardian')
}
