/**
 * What a click on a grid tile means, worked out as a plain value. The hook
 * (useBattleControls.ts) then does it: sends an action to the rules and/or
 * changes the mode. Splitting the decision from the doing lets the rules for
 * clicks be tested on their own.
 */
import type { Battle } from '../../../battle/battleState'
import { tileKey, type Tile } from '../../../battle/grid'
import type { Reachable } from '../../../battle/board/paths'
import type { SpellId } from '../../../battle/magic/spells'
import { isStructure } from '../../../battle/board/structures'
import type { BattleUnit } from '../../../battle/units'
import { activeMove, aimedTalentOf, isDashing, isMenuOpen, type Mode, type Move, type TalentMove } from './battleModes'
import { walkRoute } from './walkSteps'
import { unitOnTile } from './battleTargets'

/** What to do about one click. */
export type ClickCommand =
  /** Nothing happens (mid-walk, the battle is over, a parry is up, or the menu is open and nothing usable was clicked). */
  | { kind: 'ignore' }
  /** Cast the aimed spell at the tile (if it can go there). */
  | { kind: 'aim'; unit: BattleUnit; spell: SpellId; tile: Tile }
  /** Noelani dashes to the tile (if she can land there). */
  | { kind: 'dash'; unit: BattleUnit; tile: Tile }
  /** Vairess uses Fairydust or Blink on the tile (if it can go there). */
  | { kind: 'talent'; unit: BattleUnit; talent: TalentMove; tile: Tile }
  /** Walk the picked adventurer to the tile, along `route` (the tiles from where they stand to the tile). */
  | { kind: 'walk'; unit: BattleUnit; tile: Tile; route: Tile[] }
  /** Use the move on the unit standing (or lying) there. */
  | { kind: 'use'; unit: BattleUnit; move: Move; target: BattleUnit }
  /** Show the enemy's info beside the board. */
  | { kind: 'inspect'; enemyId: string }
  /** Pick this adventurer to move. */
  | { kind: 'pick'; unit: BattleUnit }
  /** Let go of whoever was picked. */
  | { kind: 'letGo' }

/** Everything a click decision looks at (the board's highlights are worked out before this, in the hook). */
export interface ClickContext {
  battle: Battle
  mode: Mode
  selected: BattleUnit | undefined
  reachable: Reachable
  targets: Set<string>
  /** The aimed spell being aimed, or null. */
  aiming: SpellId | null
}

/** What clicking this tile does. The checks go in order; the first that fits wins. */
export const decideClick = (context: ClickContext, tile: Tile): ClickCommand => {
  const { battle, mode, selected, reachable, targets, aiming } = context
  const here = unitOnTile(battle, tile)
  if (mode.kind === 'walking' || battle.result !== 'fighting' || battle.parry) return { kind: 'ignore' }
  if (aiming && selected) return { kind: 'aim', unit: selected, spell: aiming, tile }
  if (isDashing(mode) && selected) return { kind: 'dash', unit: selected, tile }
  const talent = aimedTalentOf(mode)
  if (talent && selected) return { kind: 'talent', unit: selected, talent, tile }
  if (mode.kind === 'moving' && selected && reachable.has(tileKey(tile))) {
    return { kind: 'walk', unit: selected, tile, route: walkRoute(mode.path, tile, reachable) }
  }
  if (isMenuOpen(mode) && selected && here && targets.has(here.id)) return { kind: 'use', unit: selected, move: activeMove(mode), target: here }
  // Clicking an enemy, the cart or a door shows what it is.
  if (here && (here.side === 'enemy' || isStructure(here))) return { kind: 'inspect', enemyId: here.id }
  if (mode.kind === 'idle' || mode.kind === 'moving') {
    // A click on an adventurer who can still act picks them; a click anywhere else lets go.
    if (here && here.side === 'party' && !here.acted) return { kind: 'pick', unit: here }
    return { kind: 'letGo' }
  }
  return { kind: 'ignore' }
}
