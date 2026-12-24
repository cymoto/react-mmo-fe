/**
 * useBattleControls: what the player is doing on the grid right now, and
 * what each click and mouse move means. This is screen state only (not
 * saved): the game rules only hear about finished commands like "move a1
 * to 4,2" or "attack e3".
 *
 * The steps for one adventurer, like Fire Emblem (see battleModes.ts):
 * 1. "moving": click an adventurer. Reachable tiles turn blue, and a gold
 *    arrow follows the mouse. Click a blue tile (or the arrow's end) to walk.
 * 2. "walking": the adventurer steps along the arrow, one tile at a time.
 * 3. "acting": pick Attack, a spell, Wait, or Back (to take the move back).
 *    Clicking a red (attackable) enemy attacks it straight away. Hovering a
 *    button tints that move's range and lights up who it reaches (red for
 *    enemies, green for allies). Escape takes the adventurer back to where they started.
 * 4. "targeting": after picking Attack or a spell, click who it's for.
 *    For an aimed spell (Fireball, Lightning Bolt) the tiles it can be aimed
 *    at light up instead; hovering one shows what it would hit, and a click casts it.
 *
 * Casting a spell (not a miracle) doesn't go to the rules straight away: the
 * casting card pops up first (CastCard.tsx), and when its game is done it
 * sends the cast with how the game went (finishCast). While it's up, nothing
 * else can be done.
 *
 * A normal attack with a ranged weapon (a bow, musket, mortar...) works the
 * same way: the aiming card pops up first (AimCard.tsx), and when the shot is
 * fired it sends the attack with where the crosshair was (finishShot). While
 * it's up, nothing else can be done either, so Escape or End turn can't take back a bad shot.
 *
 * A normal attack with a melee weapon (a sword, axe, mace...) has the strike card
 * (StrikeCard.tsx): a marker wanders along a green / yellow / red bar, and when it's
 * stopped the attack is sent with where it stopped (finishStrike). It blocks the board the same way.
 *
 * Clicking an enemy (one you aren't attacking right then) shows its info
 * on the right of the board. Hovering an enemy you can hit with an attack
 * or spell shows the forecast: its dodge chance and the damage you'd do.
 *
 * While the parry arrow game is up (the enemy turn is paused), nothing else
 * on the grid can be clicked; answerParry sends the arrows pressed.
 *
 * How it's split up: the deciding is done by plain functions in
 * battleModes.ts (the next mode), battleTargets.ts (who can be hit) and
 * clickDecision.ts (what a click means), and the commands it sends are built
 * in battleActions.ts. This hook only holds the state, runs the walking
 * timer, and sends actions to the rules.
 */
import { useEffect, useState } from 'react'
import { canCastAt } from '../../../battle/aimedSpells'
import { findUnit, moveTargets, type Battle } from '../../../battle/battleState'
import type { Tile } from '../../../battle/grid'
import type { Reachable } from '../../../battle/paths'
import type { AimAttempt } from '../../../battle/aimAttempt'
import type { CastAttempt } from '../../../battle/castAttempt'
import type { StrikeAttempt } from '../../../battle/strikeAttempt'
import type { SpellId } from '../../../battle/spells'
import type { BattleUnit } from '../../../battle/units'
import type { EquippedGear } from '../../../gear/gear'
import { findAdventurer } from '../../../heroes/adventurers'
import type { Game } from '../../useGame'
import {
  answerParryCommand,
  cancelMoveCommand,
  castAtCommand,
  endTurnCommand,
  moveCommand,
  waitCommand,
  walkCommand,
  type BattleCommand,
} from './battleActions'
import { ownedAction, type BattleOwner } from '../battleOwner'
import {
  afterWalkStep,
  backToStart,
  currentMode,
  isMenuOpen,
  previewing,
  shownMove,
  drawnTile,
  idle,
  menuUnitOf,
  modeOffBoard,
  modeOnHover,
  startMoving,
  stepBack,
  walkStepDelay,
  type Mode,
  type Move,
} from './battleModes'
import { aimingInfo, forecastAt, isFriendlyMove, livingEnemy, rangeTiles, targetIds, type Forecast } from './battleTargets'
import { needsAimingGame, shotActionFor, type PendingShot } from '../minigames/aim/aimCard'
import { castActionFor, needsCastingGame, type PendingCast } from '../minigames/spell/castCard'
import { needsStrikeGame, strikeActionFor, type PendingStrike } from '../minigames/strike/strikeCard'
import { decideClick, type ClickCommand } from './clickDecision'

// These moved to battleModes.ts and battleTargets.ts; they're passed on from here so other files can keep importing them from this one.
export type { Forecast, Mode, Move }
export { canUse, hasAnyUse } from './battleTargets'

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
  /** Tile keys the hovered (or picked) move reaches, tinted on the board. Empty when no move is shown. */
  range: Set<string>
  /** True when that move is cast on your own side (its tint is green, not red). */
  friendlyRange: boolean
  /** The mouse came onto a menu button (its move), or left the buttons (null). */
  previewMove: (move: Move | null) => void
  /** Escape: take the adventurer back to where they started their walk, or let go. */
  backToStart: () => void
  /** The enemy (or cart, or gate door) the player clicked to look at, shown on the right. */
  inspected: BattleUnit | undefined
  /** Closes the enemy's info (clicking the enemy again opens it). */
  stopInspecting: () => void
  /** The hit under the mouse, while about to attack or cast on an enemy. */
  forecast: Forecast | null
  /** What an adventurer, troop or bandit on the grid is wearing (so they can be drawn in it), or null for any other enemy. */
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
  /** Go back one step: from targeting to the menu, from the menu to before the move, or let go. */
  back: () => void
  endTurn: () => void
  /** Sends the arrows pressed in the parry arrow game. */
  answerParry: (keys: string[]) => void
  /** The spell waiting on the casting game (the casting card is up), or null. */
  casting: PendingCast | null
  /** The casting game is done: sends the spell with how it went (the rules cast it, or it fizzles). */
  finishCast: (attempt: CastAttempt) => void
  /** The ranged attack waiting on the aiming game (the aiming card is up), or null. */
  shot: PendingShot | null
  /** The aiming game is done: sends the attack with where the shot went (the rules hit, or it misses). */
  finishShot: (aim: AimAttempt) => void
  /** The melee attack waiting on the strike game (the strike card is up), or null. */
  strike: PendingStrike | null
  /** The strike game is done: sends the attack with where the marker stopped (the rules work out how hard it lands). */
  finishStrike: (strike: StrikeAttempt) => void
}

/** Sends one battle action to the rules, with the battle's owner (the quest's or the fight's id) and the player filled in. */
type SendBattleAction = (command: BattleCommand) => void

/**
 * `owner` says whose battle this is: the quest under way's or a garrison
 * fight's (see battleOwner.ts). Every action sent names it, so the rules
 * run the command on the right battle. Everything else works the same for both.
 */
export function useBattleControls(game: Game, owner: BattleOwner, battle: Battle): BattleControls {
  // `chosen` is the mode as last set by a click or a timer. It's checked against the battle
  // on every draw (currentMode), since the battle can move on underneath it (a turn ends, someone falls).
  const [chosen, setMode] = useState<Mode>(idle)
  const [inspectedId, setInspectedId] = useState<string | null>(null)
  const [castChosen, setCasting] = useState<PendingCast | null>(null)
  const [shotChosen, setShot] = useState<PendingShot | null>(null)
  const [strikeChosen, setStrike] = useState<PendingStrike | null>(null)
  // The pending spell, shot or strike only counts while the battle is on and its caster is still there, so a card can never get stuck.
  const casting = castChosen && battle.result === 'fighting' && findUnit(battle, castChosen.unit) ? castChosen : null
  const shot = shotChosen && battle.result === 'fighting' && findUnit(battle, shotChosen.unit) ? shotChosen : null
  const strike = strikeChosen && battle.result === 'fighting' && findUnit(battle, strikeChosen.unit) ? strikeChosen : null
  // A quick-time card is up: the casting, aiming or strike card.
  const cardUp = casting !== null || shot !== null || strike !== null
  // While one is up nobody is picked, so no menu shows and nothing on the grid reacts.
  const mode = cardUp ? idle() : currentMode(chosen, battle)
  const selected = 'unit' in mode ? findUnit(battle, mode.unit) : undefined
  const reachable: Reachable = mode.kind === 'moving' && selected ? moveTargets(battle, selected) : new Map()

  useWalkingTimer(mode, setMode)

  const send: SendBattleAction = (command) => game.send(ownedAction(owner, command) as never)
  const targets = targetIds(battle, mode, selected)
  const { aiming, aimable, aimHits, hovered } = aimingInfo(battle, mode, selected)

  /** Casts the aimed spell at the tile if it can go there (after the casting game), and otherwise stays aiming. */
  const aimAt = (unit: BattleUnit, spell: SpellId, tile: Tile) => {
    if (!canCastAt(battle, unit, spell, tile)) return
    if (needsCastingGame(spell)) setCasting({ unit: unit.id, spell, at: tile })
    else send(castAtCommand(unit.id, spell, tile))
    setMode(idle())
  }

  /**
   * Uses a move on a unit: a spell starts the casting game first, a ranged attack the aiming game,
   * a melee attack the strike game; anything else (a miracle) is sent straight away.
   */
  const actOn = (unit: BattleUnit, move: Move, target: BattleUnit) => {
    if (needsCastingGame(move)) setCasting({ unit: unit.id, spell: move, target: target.id })
    else if (needsAimingGame(unit, move)) setShot({ unit: unit.id, target: target.id })
    else if (needsStrikeGame(unit, move)) setStrike({ unit: unit.id, target: target.id })
    else send(moveCommand(unit, move, target))
    setMode(idle())
  }

  /** The casting card is done: send the spell with how its game went. */
  const finishCast = (attempt: CastAttempt) => {
    if (!casting) return
    send(castActionFor(casting, attempt))
    setCasting(null)
  }

  /** The aiming card is done: send the attack with where the shot went. */
  const finishShot = (aim: AimAttempt) => {
    if (!shot) return
    send(shotActionFor(shot, aim))
    setShot(null)
  }

  /** The strike card is done: send the attack with where the marker stopped. */
  const finishStrike = (stopped: StrikeAttempt) => {
    if (!strike) return
    send(strikeActionFor(strike, stopped))
    setStrike(null)
  }

  /** Does what decideClick said a click means. */
  const carryOut = (command: ClickCommand) => {
    switch (command.kind) {
      case 'aim':
        return aimAt(command.unit, command.spell, command.tile)
      case 'walk':
        // Sends the move, then shows the adventurer walking along the route.
        send(walkCommand(command.unit.id, command.tile))
        return setMode({ kind: 'walking', unit: command.unit.id, path: command.route, step: 0 })
      case 'use':
        return actOn(command.unit, command.move, command.target)
      case 'inspect':
        return setInspectedId(command.enemyId)
      case 'pick':
        return setMode(startMoving(command.unit))
      case 'letGo':
        return setMode(idle())
      case 'ignore':
        return
    }
  }

  /** Changes the mode when there's a change to make (null means nothing changes). */
  const changeMode = (next: Mode | null) => {
    if (next) setMode(next)
  }

  /** Goes to the mode a step back says, first asking the rules to undo the walk when it says to. */
  const goBack = (step: ReturnType<typeof stepBack>) => {
    if (!step) return
    if (step.cancelMoveOf) send(cancelMoveCommand(step.cancelMoveOf))
    setMode(step.next)
  }
  const range = shownRange(battle, mode, selected)

  return {
    mode,
    selected,
    reachable,
    arrow: mode.kind === 'moving' ? mode.path : [],
    targets,
    aimable,
    aimHits,
    range: range.tiles,
    friendlyRange: range.friendly,
    previewMove: (move) => setMode(previewing(mode, move)),
    backToStart: () => goBack(backToStart(mode, selected)),
    inspected: livingEnemy(battle, inspectedId),
    stopInspecting: () => setInspectedId(null),
    // An aimed spell shows its tiles instead of a forecast.
    forecast: aiming ? null : forecastAt(battle, mode, selected, targets, hovered),
    gearOf: (unit) => gearInHand(game, unit),
    drawnTile: (unit) => drawnTile(mode, unit),
    hoverTile: (tile) => changeMode(modeOnHover(mode, tile, selected, reachable)),
    leaveBoard: () => changeMode(modeOffBoard(mode)),
    clickTile: (tile) => carryOut(decideClick({ battle, mode, selected, reachable, targets, aiming }, tile)),
    back: () => goBack(stepBack(mode)),
    ...menuButtons(mode, send, setMode),
    // End turn waits until the casting, aiming or strike card is done.
    endTurn: () => {
      if (cardUp) return
      send(endTurnCommand())
      setMode(idle())
    },
    casting,
    finishCast,
    shot,
    finishShot,
    strike,
    finishStrike,
  }
}

/**
 * The range tint on the board: the tiles the move under the mouse (or the one picked) reaches,
 * and whether it's cast on allies. Nothing while acting with no button hovered.
 */
function shownRange(battle: Battle, mode: Mode, unit: BattleUnit | undefined): { tiles: Set<string>; friendly: boolean } {
  if (!unit || !isMenuOpen(mode) || (mode.kind === 'acting' && !mode.preview)) return { tiles: new Set(), friendly: false }
  const move = shownMove(mode)
  return { tiles: rangeTiles(battle, unit, move), friendly: isFriendlyMove(move) }
}

/**
 * What a unit is wearing: the armor comes from the adventurer; the weapon is whichever one they hold right now (they can switch).
 * A garrison troop or a bandit isn't an adventurer: it carries its outfit on the unit (see troops.ts and enemies.ts).
 */
function gearInHand(game: Game, unit: BattleUnit): EquippedGear | null {
  // The outfit's armor is drawn from the unit itself (see spriteLayersFor), so only the weapon in hand is passed.
  if (unit.outfit) return { armor: null, weapon: unit.weapon ?? unit.outfit.weapon }
  const gear = unit.side === 'party' ? findAdventurer(game.state.adventurers, unit.id)?.gear : undefined
  return gear ? { ...gear, weapon: unit.weapon } : null
}

/** The menu's buttons: pick a move, wait, and answer the parry arrow game. (End turn is in the hook.) */
function menuButtons(mode: Mode, send: SendBattleAction, setMode: (mode: Mode) => void) {
  /** The adventurer whose menu is open, or null when no menu is open. */
  const menuUnit = menuUnitOf(mode)
  return {
    pickMove: (move: Move) => 'unit' in mode && setMode({ kind: 'targeting', unit: mode.unit, move }),
    wait: () => {
      if (!menuUnit) return
      send(waitCommand(menuUnit))
      setMode(idle())
    },
    answerParry: (keys: string[]) => send(answerParryCommand(keys)),
  }
}

/**
 * While walking, steps the drawing along the arrow, then shows the menu.
 * useEffect runs after each draw where `mode` changed; it sets one timer for the next step,
 * and that step's new mode makes it run again, until the walk is over.
 */
function useWalkingTimer(mode: Mode, setMode: (mode: Mode) => void): void {
  useEffect(() => {
    if (mode.kind !== 'walking') return
    const timer = setTimeout(() => setMode(afterWalkStep(mode)), walkStepDelay(mode))
    // React runs this cleanup if the mode changes first, so an old timer can't fire late.
    return () => clearTimeout(timer)
  }, [mode, setMode])
}
