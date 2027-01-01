/**
 * Small plain functions behind useNavalControls.ts: what the sea battle screen draws for the
 * mode the player is in. The popup beside the picked ship (menuFor), the broadside band to shade
 * (bandFor), where the keyboard's teal outline goes (outlineTile), and the mode after a sail
 * (menuOrIdle). No React here, so they're easy to read and test.
 */
import type { Tile } from '../../battle/grid'
import { findShip, type NavalBattle } from '../../naval/navalBattle'
import type { Broadside, Ship } from '../../naval/ships'
import { actingMode, idleMode, type NavalMode } from './navalModes'
import type { ShipMenuLine } from './shipMenu'
import type { SeaCursor } from './useSeaCursor'

/** The popup beside the picked ship, when it's open. */
export interface NavalMenu {
  ship: Ship
  lines: ShipMenuLine[]
  /** The line the keyboard's cursor (or the mouse) is on. */
  line: number
  /** True while a target is being picked: the popup only shows the picked order, and clicks go through it. */
  passive: boolean
  /** The tile of the target being picked, which the popup moves out of the way of. */
  keepClear?: Tile
}

/** The side of your ship a broadside is being aimed (or looked at in the popup) from, to light up its band. */
export interface BroadsideBand {
  ship: Ship
  side: Broadside
}

/** After a sail: the popup beside the ship, or nobody picked if it's gone (or the battle ended). */
export const menuOrIdle = (battle: NavalBattle, shipId: string): NavalMode => {
  const ship = findShip(battle, shipId)
  return ship && !battle.result ? actingMode(battle, ship) : idleMode()
}

/** The popup beside your picked ship while it's open (its lines, or only the picked order while a target is picked), or null. */
export const menuFor = (mode: NavalMode, mine: Ship | undefined, lines: ShipMenuLine[], aimedAt: Ship | undefined): NavalMenu | null => {
  if (!mine || (mode.kind !== 'acting' && mode.kind !== 'targeting')) return null
  return { ship: mine, lines, line: mode.line, passive: mode.kind === 'targeting', keepClear: aimedAt?.tile }
}

/** The broadside band to shade: the side being aimed, or the side of the popup line the cursor is on. */
export const bandFor = (mode: NavalMode, mine: Ship | undefined, lines: ShipMenuLine[]): BroadsideBand | null => {
  if (!mine) return null
  const id = mode.kind === 'targeting' ? mode.order : mode.kind === 'acting' ? lines[mode.line]?.id : undefined
  return id === 'port' || id === 'starboard' ? { ship: mine, side: id } : null
}

/** Where the teal outline goes: the cursor's tile with nobody picked, the target being picked, and nowhere else (or while it's hidden). */
export const outlineTile = (mode: NavalMode, cursor: SeaCursor, aimedAt: Ship | undefined): Tile | null => {
  if (!cursor.shown) return null
  if (mode.kind === 'targeting') return aimedAt?.tile ?? null
  return mode.kind === 'idle' ? cursor.tile : null
}
