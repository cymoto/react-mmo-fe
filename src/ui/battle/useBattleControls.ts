/**
 * useBattleControls: what the player is doing on the grid right now, and
 * what each click and mouse move means. This is screen state only (not
 * saved): the game rules only hear about finished commands like "move a1
 * to 4,2" or "attack e3".
 *
 * The steps for one adventurer, like Fire Emblem:
 * 1. "moving": click an adventurer. Reachable tiles turn blue, and a gold
 *    arrow follows the mouse. Click a blue tile (or the arrow's end) to walk.
 * 2. "walking": the adventurer steps along the arrow, one tile at a time.
 * 3. "acting": pick Attack, a spell, Wait, or Back (to take the move back).
 *    Clicking a red (attackable) enemy attacks it straight away.
 * 4. "targeting": after picking Attack or a spell, click who it's for.
 *    For an aimed spell (Fireball, Lightning Bolt) the tiles it can be aimed
 *    at light up instead; hovering one shows what it would hit, and a click casts it.
 *
 * Clicking an enemy (one you aren't attacking right then) shows its info
 * on the right of the board. Hovering an enemy you can hit with an attack
 * or spell shows the forecast: its dodge chance and the damage you'd do.
 *
 * While the parry arrow game is up (the enemy turn is paused), nothing else
 * on the grid can be clicked; answerParry sends the arrows pressed.
 */
import { useEffect, useState } from 'react'
import { hitForecast, type HitForecast } from '../../battle/forecast'
import { LOCAL_PLAYER } from '../../core/actions'
import { findUnit, livingUnits, moveTargets, type Battle } from '../../battle/battleState'
import { sameTile, tileKey, type Tile } from '../../battle/grid'
import { nextArrowPath, type Reachable } from '../../battle/paths'
import { canAttack, canCastOnUnit } from '../../battle/playerTurn'
import { aimTiles, canCastAt, hitTiles } from '../../battle/aimedSpells'
import { currentMoveRange } from '../../battle/haste'
import { isAimed, type SpellId } from '../../battle/spells'
import { canAfford } from '../../battle/supplies'
import type { BattleUnit } from '../../battle/units'
import { findAdventurer } from '../../heroes/adventurers'
import type { EquippedGear } from '../../gear/gear'
import type { ActiveQuest } from '../../quests/questRun'
import type { Game } from '../useGame'

/** How long the adventurer takes to step onto each tile while walking, in milliseconds. */
const STEP_MS = 130

/** "attack" for a normal attack, or the id of a spell. */
export type Move = 'attack' | SpellId

export type Mode =
  | { kind: 'idle' }
  | { kind: 'moving'; unit: string; path: Tile[] }
  | { kind: 'walking'; unit: string; path: Tile[]; step: number }
  | { kind: 'acting'; unit: string; hover?: Tile }
  | { kind: 'targeting'; unit: string; move: Move; hover?: Tile }

/** The hit the mouse is on right now: who would hit whom, and what it would do. */
export interface Forecast {
  attacker: BattleUnit
  target: BattleUnit
  hit: HitForecast
}

export interface BattleControls {
  mode: Mode
  /** The unit the player is working with, if any. */
  selected: BattleUnit | undefined
  /** Where the selected adventurer can walk (empty unless picking a tile). */
  reachable: Reachable
  /** The gold arrow, tile by tile (empty when there's no arrow). */
  arrow: Tile[]
  /** Ids of the units the current move (or a normal attack while acting) can be used on. */
  targets: Set<string>
  /** Tile keys an aimed spell can be aimed at (empty unless aiming one). */
  aimable: Set<string>
  /** Tile keys the aimed spell would hit from the tile under the mouse. */
  aimHits: Set<string>
  /** The enemy the player clicked to look at, shown on the right. */
  inspected: BattleUnit | undefined
  /** Closes the enemy's info (clicking the enemy again opens it). */
  stopInspecting: () => void
  /** The hit under the mouse, while about to attack or cast on an enemy. */
  forecast: Forecast | null
  /** What an adventurer on the grid is wearing (so they can be drawn in it), or null for an enemy. */
  gearOf: (unit: BattleUnit) => EquippedGear | null
  /** Where to draw a unit: the walking adventurer is drawn partway along the arrow. */
  drawnTile: (unit: BattleUnit) => Tile
  hoverTile: (tile: Tile) => void
  /** The mouse left the board: forget the tile it was on, so no forecast lingers. */
  leaveBoard: () => void
  clickTile: (tile: Tile) => void
  /** Pick Attack or a spell from the menu. */
  pickMove: (move: Move) => void
  wait: () => void
  /** Swap to the adventurer's secondary weapon (or back). It takes no action. */
  switchWeapon: () => void
  /** Go back one step: from targeting to the menu, from the menu to before the move, or let go. */
  back: () => void
  endTurn: () => void
  /** Sends the arrows pressed in the parry arrow game. */
  answerParry: (keys: string[]) => void
}

export function useBattleControls(game: Game, quest: ActiveQuest, battle: Battle): BattleControls {
  const [chosen, setMode] = useState<Mode>({ kind: 'idle' })
  const [inspectedId, setInspectedId] = useState<string | null>(null)
  const mode = currentMode(chosen, battle)
  const selected = 'unit' in mode ? findUnit(battle, mode.unit) : undefined
  const reachable: Reachable = mode.kind === 'moving' && selected ? moveTargets(battle, selected) : new Map()

  useWalkingTimer(mode, setMode)

  const send = (action: Record<string, unknown>) => game.send({ ...action, quest: quest.id, player: LOCAL_PLAYER } as never)
  const targets = targetIds(battle, mode, selected)
  const { aiming, aimable, aimHits, hovered } = aimingInfo(battle, mode, selected)

  /** Picks an adventurer who can still act this turn, and starts the arrow at their feet. */
  const pickAdventurer = (unit: BattleUnit) => setMode({ kind: 'moving', unit: unit.id, path: [unit.tile] })

  /** Sends the move, then shows the adventurer walking along the arrow. */
  const walkTo = (unit: BattleUnit, tile: Tile, path: Tile[]) => {
    const route = sameTile(path[path.length - 1], tile) ? path : reachable.get(tileKey(tile))!
    send({ type: 'moveUnit', unit: unit.id, to: tile })
    setMode({ kind: 'walking', unit: unit.id, path: route, step: 0 })
  }

  /** Uses the chosen move (or a normal attack) on whoever stands on the tile. */
  const useOn = (unit: BattleUnit, move: Move, target: BattleUnit) => {
    if (move === 'attack') send({ type: 'attackUnit', unit: unit.id, target: target.id })
    else send({ type: 'castSpell', unit: unit.id, spell: move, target: target.id })
    setMode({ kind: 'idle' })
  }

  /** Casts the aimed spell at the tile if it can go there, and otherwise stays aiming. */
  const aimAt = (unit: BattleUnit, spell: SpellId, tile: Tile) => {
    if (!canCastAt(battle, unit, spell, tile)) return
    send({ type: 'castSpellAt', unit: unit.id, spell, at: tile })
    setMode({ kind: 'idle' })
  }

  const clickTile = (tile: Tile) => {
    // Whoever stands on the tile, or else an ally who fell there (only Revive can be used on them).
    const standing = livingUnits(battle, 'party').concat(livingUnits(battle, 'enemy')).find((u) => sameTile(u.tile, tile))
    const here = standing ?? battle.units.find((u) => u.side === 'party' && u.hp <= 0 && sameTile(u.tile, tile))
    if (mode.kind === 'walking' || battle.result !== 'fighting' || battle.parry) return
    if (aiming && selected) return aimAt(selected, aiming, tile)
    if (mode.kind === 'moving' && selected && reachable.has(tileKey(tile))) return walkTo(selected, tile, mode.path)
    if ((mode.kind === 'acting' || mode.kind === 'targeting') && selected && here && targets.has(here.id)) {
      return useOn(selected, mode.kind === 'targeting' ? mode.move : 'attack', here)
    }
    if (here && here.side === 'enemy') return setInspectedId(here.id)
    if (mode.kind === 'idle' || mode.kind === 'moving') {
      if (here && here.side === 'party' && !here.acted) return pickAdventurer(here)
      return setMode({ kind: 'idle' })
    }
  }

  const hoverTile = (tile: Tile) => {
    if (mode.kind === 'targeting' || mode.kind === 'acting') return setMode({ ...mode, hover: tile })
    if (mode.kind !== 'moving' || !selected) return
    setMode({ ...mode, path: nextArrowPath(mode.path, tile, reachable, currentMoveRange(selected)) })
  }

  const leaveBoard = () => {
    if ((mode.kind === 'acting' || mode.kind === 'targeting') && mode.hover) setMode({ ...mode, hover: undefined })
  }

  const back = () => {
    if (mode.kind === 'targeting') return setMode({ kind: 'acting', unit: mode.unit })
    if (mode.kind === 'acting') {
      send({ type: 'cancelMove', unit: mode.unit })
      return setMode({ kind: 'idle' })
    }
    if (mode.kind === 'moving') setMode({ kind: 'idle' })
  }

  return {
    mode,
    selected,
    reachable,
    arrow: mode.kind === 'moving' ? mode.path : [],
    targets,
    aimable,
    aimHits,
    inspected: livingEnemy(battle, inspectedId),
    stopInspecting: () => setInspectedId(null),
    forecast: aiming ? null : forecastAt(battle, mode, selected, targets, hovered),
    gearOf: (unit) => gearInHand(game, unit),
    drawnTile: (unit) => (mode.kind === 'walking' && unit.id === mode.unit ? mode.path[mode.step] : unit.tile),
    hoverTile,
    leaveBoard,
    clickTile,
    back,
    ...menuButtons(mode, send, setMode),
  }
}

/**
 * For an aimed spell (Fireball, Lightning Bolt): the spell being aimed, the tiles it can be aimed at,
 * the tiles it would hit from the tile under the mouse, and that tile. Empty sets when not aiming.
 */
function aimingInfo(battle: Battle, mode: Mode, selected: BattleUnit | undefined) {
  const aiming = aimedSpellOf(mode)
  const hovered = mode.kind === 'targeting' || mode.kind === 'acting' ? mode.hover : undefined
  const canAim = aiming && selected && canAfford(battle, selected, aiming)
  const aimable = canAim ? keysOf(aimTiles(battle, selected, aiming)) : new Set<string>()
  const aimsHere = canAim && hovered && aimable.has(tileKey(hovered))
  const aimHits = aimsHere ? keysOf(hitTiles(battle, selected, aiming, hovered)) : new Set<string>()
  return { aiming, aimable, aimHits, hovered }
}

/** What a unit is wearing: the armor comes from the adventurer; the weapon is whichever one they hold right now (they can switch). */
function gearInHand(game: Game, unit: BattleUnit) {
  const gear = unit.side === 'party' ? findAdventurer(game.state.adventurers, unit.id)?.gear : undefined
  return gear ? { ...gear, weapon: unit.weapon } : null
}

/** The menu's buttons: pick a move, wait, switch weapons, end the turn, and answer the parry arrow game. */
function menuButtons(mode: Mode, send: (action: Record<string, unknown>) => void, setMode: (mode: Mode) => void) {
  /** The adventurer whose menu is open, or null when no menu is open. */
  const menuUnit = mode.kind === 'acting' || mode.kind === 'targeting' ? mode.unit : null
  return {
    pickMove: (move: Move) => 'unit' in mode && setMode({ kind: 'targeting', unit: mode.unit, move }),
    wait: () => {
      if (!menuUnit) return
      send({ type: 'waitUnit', unit: menuUnit })
      setMode({ kind: 'idle' })
    },
    switchWeapon: () => {
      if (!menuUnit) return
      send({ type: 'switchWeapon', unit: menuUnit })
      // Back to the menu, since what the attack can reach has changed.
      setMode({ kind: 'acting', unit: menuUnit })
    },
    endTurn: () => {
      send({ type: 'endTurn' })
      setMode({ kind: 'idle' })
    },
    answerParry: (keys: string[]) => send({ type: 'answerParry', keys }),
  }
}

/**
 * The mode to show, checked against the battle. If the battle moved on
 * (the turn ended, someone fell) a stale mode drops back to idle. And an
 * adventurer who has walked but not acted (say, after a reload) gets the menu.
 */
function currentMode(chosen: Mode, battle: Battle): Mode {
  if (battle.result !== 'fighting' || battle.parry) return { kind: 'idle' }
  if ('unit' in chosen) {
    const unit = findUnit(battle, chosen.unit)
    const stillReady = unit && unit.hp > 0 && !unit.acted
    const fitsMoving = chosen.kind !== 'moving' || !unit?.moved
    if (stillReady && fitsMoving) return chosen
  }
  const halfway = livingUnits(battle, 'party').find((unit) => unit.moved && !unit.acted)
  return halfway ? { kind: 'acting', unit: halfway.id } : { kind: 'idle' }
}

/** While walking, steps the drawing along the arrow, then shows the menu. */
function useWalkingTimer(mode: Mode, setMode: (mode: Mode) => void): void {
  useEffect(() => {
    if (mode.kind !== 'walking') return
    const atEnd = mode.step >= mode.path.length - 1
    const timer = setTimeout(
      () => setMode(atEnd ? { kind: 'acting', unit: mode.unit } : { ...mode, step: mode.step + 1 }),
      atEnd ? 0 : STEP_MS,
    )
    // React runs this cleanup if the mode changes first, so an old timer can't fire late.
    return () => clearTimeout(timer)
  }, [mode, setMode])
}

/** The enemy with this id, if it's still standing. */
function livingEnemy(battle: Battle, id: string | null): BattleUnit | undefined {
  const unit = id ? findUnit(battle, id) : undefined
  return unit && unit.side === 'enemy' && unit.hp > 0 ? unit : undefined
}

/**
 * The forecast for the enemy under the mouse, if the current move (or a
 * normal attack, while the menu is up) can hit it. Heals and aimed spells
 * get none: a heal isn't a hit, and an aimed spell shows its tiles instead.
 */
function forecastAt(battle: Battle, mode: Mode, unit: BattleUnit | undefined, targets: Set<string>, tile: Tile | undefined): Forecast | null {
  if (!unit || !tile || (mode.kind !== 'acting' && mode.kind !== 'targeting')) return null
  const target = livingUnits(battle, 'enemy').find((enemy) => sameTile(enemy.tile, tile))
  if (!target || !targets.has(target.id)) return null
  const move: Move = mode.kind === 'targeting' ? mode.move : 'attack'
  return { attacker: unit, target, hit: hitForecast(unit, move, target, battle.map) }
}

/** The aimed spell being aimed right now, if any. */
function aimedSpellOf(mode: Mode): SpellId | null {
  return mode.kind === 'targeting' && mode.move !== 'attack' && isAimed(mode.move) ? mode.move : null
}

function keysOf(tiles: Tile[]): Set<string> {
  return new Set(tiles.map(tileKey))
}

/** Who the current move can be used on. While acting (before picking), it's enemies a normal attack reaches. */
function targetIds(battle: Battle, mode: Mode, unit: BattleUnit | undefined): Set<string> {
  if (!unit || (mode.kind !== 'acting' && mode.kind !== 'targeting')) return new Set()
  const move: Move = mode.kind === 'targeting' ? mode.move : 'attack'
  if (!canAfford(battle, unit, move)) return new Set()
  return new Set(battle.units.filter((target) => canUse(battle, unit, move, target)).map((target) => target.id))
}

/** True if the move can be used at all from here: on some unit, or (for an aimed spell) at some tile. */
export function hasAnyUse(battle: Battle, unit: BattleUnit, move: Move): boolean {
  // Out of arrows, gunpowder, crystals or reverence for this move.
  if (!canAfford(battle, unit, move)) return false
  if (move !== 'attack' && isAimed(move)) return aimTiles(battle, unit, move).some((tile) => canCastAt(battle, unit, move, tile))
  return battle.units.some((target) => canUse(battle, unit, move, target))
}

/** True if the unit can use this move on the target from where it stands (Revive goes on a fallen ally). */
export function canUse(battle: Battle, unit: BattleUnit, move: Move, target: BattleUnit): boolean {
  return move === 'attack' ? canAttack(unit, target, battle.map) : canCastOnUnit(battle, unit, move, target)
}
