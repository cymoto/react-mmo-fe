/**
 * Penelope's Bodyguard link (n, 2026-12-31): who is guarding whom. Using Bodyguard (bodyguard.ts) ties
 * her to one ally standing on one of the 4 tiles next to her. The link is two fields:
 * - `guarding` on her unit: the ally's id,
 * - `guardedBy` on the ally's unit: her id.
 *
 * While the link holds, every hit meant for the ally lands on her instead (hitTakerOf). It holds only
 * while both are standing and still side by side, so it breaks the moment either one leaves the other's
 * side (walking, Blink, Dash...) or falls: replaceUnit in battleState.ts calls withGuardLinksChecked on
 * every changed unit, which drops a broken link from both. It also ends at the start of your next turn
 * (withoutGuards, called by newTurn.ts).
 *
 * Only types and the grid are imported here, so battleState.ts and every damage rule can use these
 * without a loop of imports. Pure: no React, no timers.
 */
import type { Battle } from '../../battle/battleState'
import { distance } from '../../battle/grid'
import type { BattleUnit } from '../../battle/units'

/** The part of a battle these rules read: who is on the board. */
type UnitsOf = Pick<Battle, 'units'>

/** True when the guard and the ally are tied together, both standing, on tiles next to each other (up, down, left or right). */
const linkHolds = (guard: BattleUnit, ally: BattleUnit): boolean => {
  return guard.guarding === ally.id && ally.guardedBy === guard.id && guard.hp > 0 && ally.hp > 0 && distance(guard.tile, ally.tile) === 1
}

/** The unit with this id as the battle has it now, if any. */
const current = (battle: UnitsOf, id: string | undefined): BattleUnit | undefined => {
  return id === undefined ? undefined : battle.units.find((unit) => unit.id === id)
}

/** The guard protecting this unit now (Penelope), or undefined when nobody is. Both are read fresh from the battle. */
export const guardOf = (battle: UnitsOf, unit: BattleUnit): BattleUnit | undefined => {
  const ally = current(battle, unit.id) ?? unit
  const guard = current(battle, ally.guardedBy)
  return guard && linkHolds(guard, ally) ? guard : undefined
}

/** The ally this guard protects now, or undefined when she guards nobody. */
export const guardedAllyOf = (battle: UnitsOf, guard: BattleUnit): BattleUnit | undefined => {
  const her = current(battle, guard.id) ?? guard
  const ally = current(battle, her.guarding)
  return ally && linkHolds(her, ally) ? ally : undefined
}

/**
 * Who really takes a hit meant for `meant`, as the battle has them now: her when she guards them,
 * otherwise `meant` itself. Every damage rule asks this first, then works the hit out against the one
 * it gives back (their defense, Barrier, Sparkleshield and dodge).
 */
export const hitTakerOf = (battle: UnitsOf, meant: BattleUnit): BattleUnit => {
  return guardOf(battle, meant) ?? current(battle, meant.id) ?? meant
}

/** What the log says when she takes a hit meant for her ally (n): "Penelope takes the hit for Bran." */
export const takesTheHitLine = (guard: BattleUnit, ally: BattleUnit): string => {
  return `${guard.name} takes the hit for ${ally.name}.`
}

/**
 * The log lines for a hit that `taker` took when it was meant for `meant`: "Penelope takes the hit for Bran."
 * when she took it for her ally, and none when it hit the one it was meant for. Damage rules spread these
 * into addLog, so the line only shows when she stepped in.
 */
export const takesTheHitLines = (taker: BattleUnit, meant: BattleUnit): string[] => {
  return taker.id === meant.id ? [] : [takesTheHitLine(taker, meant)]
}

/** Every guard with the ally she protects now, for the chain drawn between them on the board. */
export const guardPairs = (battle: UnitsOf): { guard: BattleUnit; ally: BattleUnit }[] => {
  return battle.units.flatMap((guard) => {
    const ally = guard.guarding ? guardedAllyOf(battle, guard) : undefined
    return ally ? [{ guard, ally }] : []
  })
}

/**
 * The units with a new link between this guard and ally (both halves at once, since putting in one
 * half alone would look broken to withGuardLinksChecked). `guard` and `ally` are put in as given.
 */
export const withGuardLink = (units: BattleUnit[], guard: BattleUnit, ally: BattleUnit): BattleUnit[] => {
  return units.map((unit) => {
    if (unit.id === guard.id) return { ...guard, guarding: ally.id }
    if (unit.id === ally.id) return { ...ally, guardedBy: guard.id }
    return unit
  })
}

/** The unit with its half of a link taken out (both fields; a unit only ever has one of them). */
const unlinked = (unit: BattleUnit): BattleUnit => {
  // "guarding: _a" and "guardedBy: _b" take the fields out; the rest of the unit is kept as `rest`.
  const { guarding: _a, guardedBy: _b, ...rest } = unit
  return rest
}

/** True if the unit is one half of a link. */
const isLinked = (unit: BattleUnit): boolean => {
  return unit.guarding !== undefined || unit.guardedBy !== undefined
}

/**
 * The units after `changed` was put in: if it's half of a link that no longer holds (it walked off,
 * fell, or its partner is gone), both halves are dropped. Anything else comes back as it is.
 */
export const withGuardLinksChecked = (units: BattleUnit[], changed: BattleUnit): BattleUnit[] => {
  if (!isLinked(changed)) return units
  const partner = units.find((unit) => unit.id === (changed.guarding ?? changed.guardedBy))
  const [guard, ally] = changed.guarding !== undefined ? [changed, partner] : [partner, changed]
  if (guard && ally && linkHolds(guard, ally)) return units
  const brokenIds = new Set([changed.id, partner?.id])
  return units.map((unit) => (brokenIds.has(unit.id) && isLinked(unit) ? unlinked(unit) : unit))
}

/** Every unit with its link dropped (the start of your next turn: the guard is over). Units with none come back as they are. */
export const withoutGuards = (units: BattleUnit[]): BattleUnit[] => {
  return units.map((unit) => (isLinked(unit) ? unlinked(unit) : unit))
}
