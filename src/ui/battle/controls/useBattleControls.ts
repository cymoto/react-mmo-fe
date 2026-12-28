/**
 * useBattleControls: what the player is doing on the grid right now, and
 * what each click and mouse move means. This is screen state only (not
 * saved): the game rules only hear about finished commands like "move a1
 * to 4,2" or "attack e3".
 *
 * The steps for one adventurer, like Fire Emblem (see battleModes.ts):
 * 1. "moving": click an adventurer. Reachable tiles turn blue, and a gold
 *    arrow follows the mouse. Click a blue tile (or the arrow's end) to walk.
 *    With a ranged weapon, the tiles they could shoot from the arrow's end are tinted red.
 * 2. "walking": the adventurer steps along the arrow, one tile at a time.
 * 3. "acting": the action popup beside the adventurer (ActionPopup.tsx, its cursor in
 *    useActionPopup.ts): Attack (Shoot with a ranged weapon), Spell ▸, Miracle ▸, Wait.
 *    Clicking a red (attackable) enemy attacks it straight away. The line the cursor
 *    is on tints that move's range and lights up who it reaches (red for enemies,
 *    green for allies).
 * 4. "targeting": after picking Attack or a spell, click (or arrow to) who it's for.
 *    For an aimed spell (Fireball, Lightning Bolt) the tiles it can be aimed
 *    at light up instead; hovering one shows what it would hit, and a click casts it.
 *
 * Every step works from the keyboard too (useBattleKeys.ts): arrows or WASD move the
 * arrow, the popup's cursor or the target, Enter confirms, Escape goes back a step
 * (escapeStep: a target back to the popup, then the walk is undone), Tab / Shift+Tab
 * pick the next / previous adventurer who can still move. While nobody is picked, a teal
 * cursor (useBoardCursor.ts) moves over the tiles, and Enter or Space works on the tile under it.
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
 * in battleActions.ts. The quick-time card waiting to be played is kept by
 * useQuickTimeCards.ts, and the walk is stepped by useWalkingTimer.ts. This
 * hook only holds the mode and sends actions to the rules.
 */
import { useState } from 'react'
import { canCastAt } from '../../../battle/magic/aimedSpells'
import { findUnit, moveTargets, type Battle } from '../../../battle/battleState'
import type { Tile } from '../../../battle/grid'
import type { Reachable } from '../../../battle/board/paths'
import type { SpellId } from '../../../battle/magic/spells'
import type { BattleUnit } from '../../../battle/units'
import type { EquippedGear } from '../../../gear/gear'
import type { Game } from '../../useGame'
import { ownedAction, type BattleOwner } from '../battleOwner'
import {
  answerParryCommand,
  cancelMoveCommand,
  castAtCommand,
  endTurnCommand,
  moveCommand,
  waitCommand,
  walkCommand,
  type SendBattleAction,
} from './battleActions'
import {
  currentMode,
  escapeStep,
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
  type Mode,
  type Move,
} from './battleModes'
import { aimingInfo, forecastAt, isFriendlyMove, livingEnemy, rangeTiles, targetIds, walkShotTiles, type Forecast } from './battleTargets'
import { decideClick, type ClickCommand } from './clickDecision'
import { gearInHand } from './gearInHand'
import { startTargeting } from './keyboardTargeting'
import { useActionPopup, type ActionPopupControls } from './useActionPopup'
import { useBoardCursor, type BoardCursorControls } from './useBoardCursor'
import { useQuickTimeCards, type QuickTimeCards } from './useQuickTimeCards'
import { useWalkingTimer } from './useWalkingTimer'

/** Everything the battle screen's parts need: what to draw, and what to call on a click. The quick-time card fields come from QuickTimeCards. */
export interface BattleControls extends Omit<QuickTimeCards, 'cardUp' | 'startCardFor' | 'startAimedCastCard'> {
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
  /** Tile keys a ranged adventurer could shoot from the end of the gold arrow, tinted red while picking where to walk (see walkShotTiles). */
  walkShots: Set<string>
  /** The mouse came onto a menu button (its move), or left the buttons (null). */
  previewMove: (move: Move | null) => void
  /** Escape: close an open submenu, or go back one step (see escapeStep in battleModes.ts). */
  escape: () => void
  /** The action popup's menu and cursor (see useActionPopup.ts). */
  popup: ActionPopupControls
  /** Picks an adventurer to move (Tab and Shift+Tab use it). */
  pickUnit: (unit: BattleUnit) => void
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
  /** The keyboard's board cursor: the teal outline while nobody is picked, and on the target while picking one. */
  cursor: BoardCursorControls
  /** The mouse came onto a tile: hovers it (hoverTile), and the cursor follows it, hidden. */
  pointAt: (tile: Tile) => void
  /** The mouse left the board: forget the tile it was on, so no forecast lingers. */
  leaveBoard: () => void
  clickTile: (tile: Tile) => void
  /** Pick Attack or a spell from the popup: then pick who it's for (already on the nearest target). */
  pickMove: (move: Move) => void
  wait: () => void
  /** Go back one step: from targeting to the menu, from the menu to before the move, or let go. */
  back: () => void
  endTurn: () => void
  /** Sends the arrows pressed in the parry arrow game. */
  answerParry: (keys: string[]) => void
}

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
  const send: SendBattleAction = (command) => game.send(ownedAction(owner, command) as never)
  // The casting, aiming or strike card waiting to be played. While one is up nobody is picked,
  // so no menu shows and nothing on the grid reacts.
  const cards = useQuickTimeCards(battle, send)
  const mode = cards.cardUp ? idle() : currentMode(chosen, battle)
  const selected = 'unit' in mode ? findUnit(battle, mode.unit) : undefined
  const reachable: Reachable = mode.kind === 'moving' && selected ? moveTargets(battle, selected) : new Map()

  useWalkingTimer(mode, setMode)
  const cursor = useBoardCursor(battle, mode)

  const targets = targetIds(battle, mode, selected)
  const { aiming, aimable, aimHits, hovered } = aimingInfo(battle, mode, selected)

  // What each click and step back sends to the rules, and the mode it moves on to.
  const carryOut = clickCarrier({ battle, cards, send, setMode, inspect: setInspectedId })
  const goBack = backStepper(send, setMode)

  /** Changes the mode when there's a change to make (null means nothing changes). */
  const changeMode = (next: Mode | null) => {
    if (next) setMode(next)
  }

  const range = shownRange(battle, mode, selected)
  const buttons = menuButtons(battle, mode, selected, send, setMode)
  const previewMove = (move: Move | null) => setMode(previewing(mode, move))
  const popup = useActionPopup(battle, selected, { pickMove: buttons.pickMove, wait: buttons.wait, previewMove })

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
    walkShots: walkShotTiles(battle, mode, selected),
    previewMove,
    escape: () => {
      // An open submenu closes first, but only while the popup shows (once a spell is picked it's hidden).
      if (mode.kind === 'acting' && popup.closeSubmenu()) return
      goBack(escapeStep(mode, selected))
    },
    popup,
    pickUnit: (unit) => setMode(startMoving(unit)),
    inspected: livingEnemy(battle, inspectedId),
    stopInspecting: () => setInspectedId(null),
    // An aimed spell shows its tiles instead of a forecast.
    forecast: aiming ? null : forecastAt(battle, mode, selected, targets, hovered),
    gearOf: (unit) => gearInHand(game, unit),
    drawnTile: (unit) => drawnTile(mode, unit),
    hoverTile: (tile) => changeMode(modeOnHover(mode, tile, selected, reachable)),
    cursor,
    pointAt: (tile) => {
      changeMode(modeOnHover(mode, tile, selected, reachable))
      cursor.followMouse(tile)
    },
    leaveBoard: () => changeMode(modeOffBoard(mode)),
    clickTile: (tile) => carryOut(decideClick({ battle, mode, selected, reachable, targets, aiming }, tile)),
    back: () => goBack(stepBack(mode)),
    ...buttons,
    // End turn waits until the casting, aiming or strike card is done.
    endTurn: () => {
      if (cards.cardUp) return
      send(endTurnCommand())
      setMode(idle())
    },
    // The casting, aiming and strike cards, and what each sends once its game is done.
    casting: cards.casting,
    finishCast: cards.finishCast,
    shot: cards.shot,
    finishShot: cards.finishShot,
    strike: cards.strike,
    finishStrike: cards.finishStrike,
  }
}

/** What carrying out a click needs: the battle, the quick-time cards, and ways to send a command, change the mode and show an enemy's info. */
interface ClickDoers {
  battle: Battle
  cards: QuickTimeCards
  send: SendBattleAction
  setMode: (mode: Mode) => void
  inspect: (enemyId: string) => void
}

/** Makes the function that does what decideClick said a click means: sends it to the rules (or puts up its card first) and moves the mode on. */
function clickCarrier({ battle, cards, send, setMode, inspect }: ClickDoers): (command: ClickCommand) => void {
  /** Casts the aimed spell at the tile if it can go there (after the casting game), and otherwise stays aiming. */
  const aimAt = (unit: BattleUnit, spell: SpellId, tile: Tile) => {
    if (!canCastAt(battle, unit, spell, tile)) return
    if (!cards.startAimedCastCard(unit, spell, tile)) send(castAtCommand(unit.id, spell, tile))
    setMode(idle())
  }

  /** Uses a move on a unit: a quick-time card first when the move has one, and otherwise (a miracle) straight away. */
  const actOn = (unit: BattleUnit, move: Move, target: BattleUnit) => {
    if (!cards.startCardFor(unit, move, target)) send(moveCommand(unit, move, target))
    setMode(idle())
  }

  return (command) => {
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
        return inspect(command.enemyId)
      case 'pick':
        return setMode(startMoving(command.unit))
      case 'letGo':
        return setMode(idle())
      case 'ignore':
        return
    }
  }
}

/** Makes the function that goes to the mode a step back says, first asking the rules to undo the walk when it says to. */
function backStepper(send: SendBattleAction, setMode: (mode: Mode) => void): (step: ReturnType<typeof stepBack>) => void {
  return (step) => {
    if (!step) return
    if (step.cancelMoveOf) send(cancelMoveCommand(step.cancelMoveOf))
    setMode(step.next)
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

/** The popup's choices: pick a move, wait, and answer the parry arrow game. (End turn is in the hook.) */
function menuButtons(battle: Battle, mode: Mode, selected: BattleUnit | undefined, send: SendBattleAction, setMode: (mode: Mode) => void) {
  /** The adventurer whose menu is open, or null when no menu is open. */
  const menuUnit = menuUnitOf(mode)
  return {
    pickMove: (move: Move) => {
      if (selected && isMenuOpen(mode)) setMode(startTargeting(battle, selected, move))
    },
    wait: () => {
      if (!menuUnit) return
      send(waitCommand(menuUnit))
      setMode(idle())
    },
    answerParry: (keys: string[]) => send(answerParryCommand(keys)),
  }
}
