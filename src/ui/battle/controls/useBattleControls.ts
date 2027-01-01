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
 *    useActionPopup.ts): Attack (Shoot with a ranged weapon), Spell ▸, Miracle ▸, Item ▸, Wait.
 *    An item (a potion) is used the moment its line is picked, and the popup stays up:
 *    using one doesn't end the adventurer's go, so they can still act or take the walk back.
 *    Clicking a red (attackable) enemy attacks it straight away. The line the cursor
 *    is on tints that move's range and lights up who it reaches (red for enemies,
 *    green for allies). On an Item line it tints the item's range: green for a defensive
 *    item (a potion), red for an offensive one.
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
 * battleModes.ts (the next mode; the walk in walkSteps.ts, going back in
 * stepBack.ts), battleTargets.ts (who can be hit) and
 * clickDecision.ts (what a click means), and the commands it sends are built
 * in battleActions.ts. The quick-time card waiting to be played is kept by
 * useQuickTimeCards.ts, and the walk is stepped by useWalkingTimer.ts. This
 * hook only holds the mode and wires the parts together; the functions it hands
 * out for clicks, steps back and menu choices are made in commandCarriers.ts.
 */
import { useState } from 'react'
import { findUnit, moveTargets, type Battle } from '../../../battle/battleState'
import type { Tile } from '../../../battle/grid'
import type { Reachable } from '../../../battle/board/paths'
import type { BattleUnit } from '../../../battle/units'
import type { EquippedGear } from '../../../gear/gear'
import type { ItemId } from '../../../items/items'
import type { FaeTalentId } from '../../../config/faeTalents'
import type { Game } from '../../useGame'
import { ownedAction, type BattleOwner } from '../battleOwner'
import { endTurnCommand, giveUpCommand, type SendBattleAction } from './battleActions'
import { currentMode, idle, modeOffBoard, modeOnHover, previewing, startMoving, type ItemPreview, type Mode, type Move } from './battleModes'
import { escapeStep, stepBack } from './stepBack'
import { drawnTile } from './walkSteps'
import { aimingInfo, forecastAt, livingEnemy, shownRange, targetIds, walkShotTiles, type Forecast } from './battleTargets'
import { decideClick } from './clickDecision'
import { backStepper, clickCarrier, menuButtons, type SetMode } from './commandCarriers'
import { gearInHand } from './gearInHand'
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
  /** The cursor or mouse came onto a menu line (its move, or its item and who it'd go on), or left the lines (both null). */
  previewMove: (move: Move | null, item?: ItemPreview | null) => void
  /** Escape: close an open submenu, or go back one step (see escapeStep in stepBack.ts). */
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
  /** Use one of the adventurer's items on someone (from the popup's Item submenu). */
  useItem: (item: ItemId, target: string) => void
  /** Vairess uses a Fae talent on herself (from the popup's Fae talents submenu). */
  useTalent: (talent: FaeTalentId) => void
  /** Penelope guards an ally next to her (from the popup's Bodyguard picker). */
  bodyguard: (allyId: string) => void
  wait: () => void
  /** Go back one step: from targeting to the menu, from the menu to before the move, or let go. */
  back: () => void
  endTurn: () => void
  /** Give up the battle: it's lost, as if the party had been beaten. The screen asks first (GiveUpButton.tsx). */
  giveUp: () => void
  /** Sends the arrows pressed in the parry arrow game. */
  answerParry: (keys: string[]) => void
}

/**
 * `owner` says whose battle this is: the quest under way's or a garrison
 * fight's (see battleOwner.ts). Every action sent names it, so the rules
 * run the command on the right battle. Everything else works the same for both.
 */
export const useBattleControls = (game: Game, owner: BattleOwner, battle: Battle): BattleControls => {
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

  // What each click and step back sends to the rules, and the mode it moves on to (see commandCarriers.ts).
  const carryOut = clickCarrier({ battle, cards, send, setMode, inspect: setInspectedId })
  const goBack = backStepper(send, setMode)

  const range = shownRange(battle, mode, selected)
  const buttons = menuButtons(battle, mode, selected, send, setMode)
  const previewMove = (move: Move | null, item: ItemPreview | null = null) => setMode(previewing(mode, move, item))
  const popup = useActionPopup(battle, selected, { pickMove: buttons.pickMove, useItem: buttons.useItem, useTalent: buttons.useTalent, bodyguard: buttons.bodyguard, wait: buttons.wait, previewMove })
  const pointer = pointerHandlers({ mode, selected, reachable, cursor, setMode })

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
    cursor,
    ...pointer,
    clickTile: (tile) => carryOut(decideClick({ battle, mode, selected, reachable, targets, aiming }, tile)),
    back: () => goBack(stepBack(mode)),
    ...buttons,
    endTurn: turnEnder(cards, send, setMode),
    giveUp: giver(cards, send, setMode),
    // The casting, aiming and strike cards, and what each sends once its game is done.
    casting: cards.casting,
    finishCast: cards.finishCast,
    shot: cards.shot,
    finishShot: cards.finishShot,
    strike: cards.strike,
    finishStrike: cards.finishStrike,
  }
}

/** What the mouse handlers need: the mode and who's picked, where they can walk, the board cursor, and a way to change the mode. */
interface PointerState {
  mode: Mode
  selected: BattleUnit | undefined
  reachable: Reachable
  cursor: BoardCursorControls
  setMode: SetMode
}

/** The mouse moving over the board: hovering a tile (the arrow or target follows it) and leaving the board. */
const pointerHandlers = ({ mode, selected, reachable, cursor, setMode }: PointerState): Pick<BattleControls, 'hoverTile' | 'pointAt' | 'leaveBoard'> => {
  /** Changes the mode when there's a change to make (null means nothing changes). */
  const changeMode = (next: Mode | null) => {
    if (next) setMode(next)
  }
  const hoverTile = (tile: Tile) => changeMode(modeOnHover(mode, tile, selected, reachable))
  return {
    hoverTile,
    pointAt: (tile) => {
      hoverTile(tile)
      cursor.followMouse(tile)
    },
    leaveBoard: () => changeMode(modeOffBoard(mode)),
  }
}

/** End turn: sends it and lets go of whoever was picked, but waits until the casting, aiming or strike card is done. */
const turnEnder = (cards: QuickTimeCards, send: SendBattleAction, setMode: SetMode): () => void => {
  return () => {
    if (cards.cardUp) return
    send(endTurnCommand())
    setMode(idle())
  }
}

/** Give up: sends it and lets go of whoever was picked, but never while a casting, aiming or strike card is up. */
const giver = (cards: QuickTimeCards, send: SendBattleAction, setMode: SetMode): () => void => {
  return () => {
    if (cards.cardUp) return
    send(giveUpCommand())
    setMode(idle())
  }
}
