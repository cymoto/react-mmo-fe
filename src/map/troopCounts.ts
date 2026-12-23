/**
 * Troop counts: small sums on "how many of each kind of troop" (TroopCounts,
 * from src/config/troops.ts), like adding two counts or taking some away.
 *
 * Every helper gives back a new count and never changes the ones it was given.
 */
import { TROOP_KINDS, noTroops, type TroopCounts, type TroopKind } from '../config/troops'

/** A count made by working out each kind's number, like mapping over an array but for the four kinds of troop. */
function eachKind(countOf: (kind: TroopKind) => number): TroopCounts {
  const counts = noTroops()
  for (const kind of TROOP_KINDS) counts[kind] = countOf(kind)
  return counts
}

/** How many troops there are of every kind together. */
export function totalTroops(counts: TroopCounts): number {
  return TROOP_KINDS.reduce((total, kind) => total + counts[kind], 0)
}

/** True when there's at least one troop. */
export function hasAnyTroops(counts: TroopCounts): boolean {
  return totalTroops(counts) > 0
}

/** Two counts added together, kind by kind. */
export function addTroops(a: TroopCounts, b: TroopCounts): TroopCounts {
  return eachKind((kind) => a[kind] + b[kind])
}

/** `a` with `b` taken away, kind by kind, never below 0. */
export function troopsMinus(a: TroopCounts, b: TroopCounts): TroopCounts {
  return eachKind((kind) => Math.max(0, a[kind] - b[kind]))
}

/**
 * Takes as many of each kind from `from` as `wanted` asks for, or as many
 * as there are if that's fewer. Gives back what was taken and what's left.
 * (Used when a convoy takes its escort from the troops at home.)
 */
export function takeUpTo(from: TroopCounts, wanted: TroopCounts): { taken: TroopCounts; left: TroopCounts } {
  const taken = eachKind((kind) => Math.min(from[kind], wanted[kind]))
  return { taken, left: troopsMinus(from, taken) }
}

/**
 * Any value read as a troop count: whole numbers from 0 up for each kind,
 * with anything missing or not a number as 0. Saves and actions are plain
 * data that could hold anything, so the rules read them through this.
 */
export function wholeTroops(value: unknown): TroopCounts {
  const record = typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {}
  return eachKind((kind) => wholeFromZero(record[kind]))
}

/** A number rounded down and kept at 0 or more. Anything that isn't a number is 0. */
export function wholeFromZero(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0
}
