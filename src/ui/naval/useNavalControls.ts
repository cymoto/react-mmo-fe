/**
 * useNavalControls: what the player is doing on the sea battle screen
 * (NavalBattleView.tsx) right now, and what each click and mouse move means.
 * Screen state only: the rules only hear about finished orders (send).
 *
 * It works like the land battle: click one of your ships (or Tab to it), click a blue tile to
 * sail there along the gold arrow, and the action popup opens beside it (Port cannons,
 * Starboard cannons, Rifles, Board, Wait). Clicking the picked ship again opens the popup
 * without sailing. Escape goes back a step, and takes a sail back. A ship can sail, fire and
 * sail on, so after an order it's still picked while it has anything left. The steps are the
 * modes in navalModes.ts; the orders sent are built by the plain functions in navalOrders.ts.
 *
 * It keeps the mode, the gold arrow, the keyboard's cursor and the events being played back,
 * and hands the view what to draw and what to call. What each key does is in
 * navalKeyControls.ts, and useNavalKeys.ts listens for the keys.
 *
 * Once every one of your ships has finished its turn, the turn ends by itself after the last
 * playback, as if End turn were pressed (autoEndTurn.ts). End turn still ends it early.
 */
import { useEffect, useRef, useState } from 'react'
import type { Tile } from '../../battle/grid'
import type { NavalCommand } from '../../naval/commands'
import type { NavalEvent } from '../../naval/events'
import { nextShipArrow, reachableTiles } from '../../naval/movement'
import { findShip, shipAt, type NavalBattle } from '../../naval/navalBattle'
import { hasAnythingLeft, shipOptions, type ShipOptions } from '../../naval/shipOptions'
import type { Broadside, Ship } from '../../naval/ships'
import { keyControlsFor, type NavalKeyControls } from './navalKeyControls'
import { actingMode, idleMode, modeAfterOrder, modeForPicked, shipIdOf, type NavalMode } from './navalModes'
import { shouldAutoEndTurn } from './autoEndTurn'
import { arrowStartingOn, orderCommand, sailCommand, targetsFor, type Order } from './navalOrders'
import { shipMenuLines, type ShipMenuLine } from './shipMenu'
import { useSeaCursor, type SeaCursor } from './useSeaCursor'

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

export interface NavalControls {
  /** The id of the ship outlined on the board (your picked ship, or the enemy being looked at), or null. */
  selectedId: string | null
  /** The ship shown in the panel under the board (yours or an enemy's), if any. */
  selected: Ship | undefined
  /** Its options, when it's one of yours (for the moves left in the panel). */
  options: ShipOptions | null
  /** True while events play back or the battle is over: orders and End turn wait. */
  busy: boolean
  /** Tiles your picked ship can sail to with its moves left (only while steering). */
  reachable: Tile[]
  /** Ships the order being aimed can be used on (red). */
  targets: Ship[]
  /** The side of your ship a broadside is being aimed (or looked at in the popup) from, to light up its band. */
  band: { ship: Ship; side: Broadside } | null
  /** The gold arrow, tile by tile (empty when not steering). */
  arrow: Tile[]
  /** The popup beside your picked ship, or null when it's closed. */
  menu: NavalMenu | null
  /** Where to draw the keyboard's teal outline, or null for nowhere. */
  outline: Tile | null
  /** The events still to play back, the first one showing. */
  playing: NavalEvent[]
  /**
   * The battle just before the events being played back happened, and all of those events
   * (null before the first order), so the board can draw each ship's losses only as the
   * playback shows them (see playback/lossesAsShown.ts).
   */
  playedFrom: PlayedFrom | null
  hoverTile: (tile: Tile) => void
  clickTile: (tile: Tile) => void
  /** The mouse came onto a line of the popup. */
  hoverLine: (index: number) => void
  /** A line of the popup was clicked (or Enter was pressed on it). */
  pickLine: (index: number) => void
  endTurn: () => void
  /** The event showing has finished playing: go on to the next. */
  nextEvent: () => void
  /** What the keys do (useNavalKeys.ts calls these). */
  keys: NavalKeyControls
}

/** The battle just before a playback's events happened, and every one of those events. */
export interface PlayedFrom {
  before: NavalBattle
  events: NavalEvent[]
}

export const useNavalControls = (battle: NavalBattle, send: (command: NavalCommand) => NavalBattle | null): NavalControls => {
  const [mode, setMode] = useState<NavalMode>(idleMode)
  // The gold arrow: the course the picked ship would sail, starting on its tile.
  const [arrow, setArrow] = useState<Tile[]>([])
  // What's being played back now: the last order's events, first one showing.
  const [playing, setPlaying] = useState<NavalEvent[]>([])
  // Where that playback started from: the battle before the order, and all its events.
  const [playedFrom, setPlayedFrom] = useState<PlayedFrom | null>(null)
  const cursor = useSeaCursor(battle.sea)
  // Whether the player has given an order since their turn started (see autoEndTurn.ts).
  // useRef keeps it between draws without causing a new draw.
  const orderedThisTurn = useRef(false)

  /** Starts playing back the events that took the battle on from `before`. */
  const playBack = (before: NavalBattle, events: NavalEvent[]) => {
    setPlayedFrom({ before, events })
    setPlaying(events)
  }

  usePlaybackWhenBoardingEnds(battle, playBack)

  const pickedId = shipIdOf(mode)
  // Your picked ship (if it sank since, nobody is picked).
  const mine = pickedId ? findShip(battle, pickedId) : undefined
  const viewed = mode.kind === 'idle' && mode.viewing ? findShip(battle, mode.viewing) : undefined
  const options = mine ? shipOptions(battle, mine) : null
  const lines = mine ? shipMenuLines(battle, mine) : []
  const busy = playing.length > 0 || battle.result !== null
  const targets = mode.kind === 'targeting' && options ? targetsFor(options, mode.order) : []
  const aimedAt = mode.kind === 'targeting' ? targets[mode.target] : undefined
  const steering = mine && mode.kind === 'steering' && !busy ? mine : undefined

  /** Sends an order to the rules; if it did something, plays back what happened and goes to the mode `after` picks. */
  const run = (command: NavalCommand, after: (next: NavalBattle) => NavalMode): boolean => {
    const next = send(command)
    if (!next || next === battle) return false
    orderedThisTurn.current = command.kind !== 'endTurn'
    playBack(battle, next.events)
    setArrow([])
    setMode(after(next))
    return true
  }

  /** Picks a ship: one of yours with something left to give it orders, anyone else's (or a ship that's done) to look at it. */
  const pickShip = (ship: Ship) => {
    setArrow([])
    const canOrder = ship.side === 'player' && hasAnythingLeft(shipOptions(battle, ship))
    setMode(canOrder ? modeForPicked(battle, ship) : { kind: 'idle', viewing: ship.id })
  }

  /** Sails the ship to the tile (along the arrow), and opens its popup there. False when it can't get there. */
  const sailTo = (ship: Ship, tile: Tile): boolean => {
    const sail = sailCommand(battle, ship, arrow, tile)
    return sail ? run(sail, (next) => menuOrIdle(next, ship.id)) : false
  }

  /** Uses an order on a target, then goes on with the same ship while it has anything left. */
  const giveOrder = (ship: Ship, order: Order, target: Ship) => {
    run(orderCommand(ship, order, target), (next) => modeAfterOrder(next, ship.id))
  }

  /** A line of the popup: Wait ends the ship's turn; an order goes straight at its only target, or lights up its targets. */
  const pickLine = (index: number) => {
    const line = lines[index]
    if (busy || !mine || !options || mode.kind !== 'acting' || !line?.enabled) return
    if (line.id === 'wait') return void run({ kind: 'finishShip', shipId: mine.id }, idleMode)
    const choices = targetsFor(options, line.id)
    if (choices.length === 1) giveOrder(mine, line.id, choices[0])
    else setMode({ kind: 'targeting', shipId: mine.id, order: line.id, line: index, target: 0 })
  }

  /** The mouse moved onto a tile: the arrow follows it while steering, and a red target under it is picked. */
  const hoverTile = (tile: Tile) => {
    cursor.followMouse(tile)
    if (steering) setArrow(nextShipArrow(battle, steering, arrowStartingOn(arrow, steering), tile))
    const under = shipAt(battle, tile)
    const index = under ? targets.indexOf(under) : -1
    if (mode.kind === 'targeting' && index >= 0 && index !== mode.target) setMode({ ...mode, target: index })
  }

  /** A click on the sea: what it does depends on the step the player is at. */
  const clickTile = (tile: Tile) => {
    if (busy) return
    cursor.followMouse(tile)
    const ship = shipAt(battle, tile)
    // Picking a target: a red ship gets the order; anywhere else does nothing.
    if (mode.kind === 'targeting') {
      if (mine && ship && targets.includes(ship)) giveOrder(mine, mode.order, ship)
      return
    }
    // The popup is open: only another of your ships can be picked (the sail stays).
    if (mode.kind === 'acting') {
      if (ship?.side === 'player' && ship.id !== mine?.id) pickShip(ship)
      return
    }
    // Steering: the picked ship opens its popup without sailing, another ship is picked, a blue tile sails there.
    if (steering && ship?.id === steering.id) return setMode(actingMode(battle, steering))
    if (ship) return pickShip(ship)
    if (!steering || !sailTo(steering, tile)) setMode(idleMode())
  }

  const endTurn = () => {
    orderedThisTurn.current = false
    setMode(idleMode())
    run({ kind: 'endTurn' }, idleMode)
  }

  // After each draw: once the last playback is over and every ship of yours is done, end the turn.
  // (No list of things to watch, so it checks after every draw; the check is cheap until then.)
  useEffect(() => {
    if (shouldAutoEndTurn({ battle, playing, orderedThisTurn: orderedThisTurn.current })) endTurn()
  })

  const keys = keyControlsFor({ battle, mode, setMode, mine, steering, lines, targets, arrow, setArrow, cursor, busy, pickShip, pickLine, sailTo, giveOrder, send })

  return {
    selectedId: mine?.id ?? viewed?.id ?? null,
    selected: mine ?? viewed,
    // A ship of yours that's only being looked at (it's done) still shows its moves left.
    options: options ?? (viewed?.side === 'player' ? shipOptions(battle, viewed) : null),
    busy,
    reachable: steering ? reachableTiles(battle, steering) : [],
    targets,
    band: bandFor(mode, mine, lines),
    arrow: steering ? arrow : [],
    menu: mine && !busy && (mode.kind === 'acting' || mode.kind === 'targeting') ? { ship: mine, lines, line: mode.line, passive: mode.kind === 'targeting', keepClear: aimedAt?.tile } : null,
    outline: outlineTile(mode, cursor, aimedAt),
    playing,
    playedFrom,
    hoverTile,
    clickTile,
    hoverLine: (index) => {
      if (mode.kind === 'acting' && lines[index]?.enabled) setMode({ ...mode, line: index })
    },
    pickLine,
    endTurn,
    nextEvent: () => setPlaying(playing.slice(1)),
    keys,
  }
}

/** After a sail: the popup beside the ship, or nobody picked if it's gone (or the battle ended). */
const menuOrIdle = (battle: NavalBattle, shipId: string): NavalMode => {
  const ship = findShip(battle, shipId)
  return ship && !battle.result ? actingMode(battle, ship) : idleMode()
}

/** The broadside band to shade: the side being aimed, or the side of the popup line the cursor is on. */
const bandFor = (mode: NavalMode, mine: Ship | undefined, lines: ShipMenuLine[]): NavalControls['band'] => {
  if (!mine) return null
  const id = mode.kind === 'targeting' ? mode.order : mode.kind === 'acting' ? lines[mode.line]?.id : undefined
  return id === 'port' || id === 'starboard' ? { ship: mine, side: id } : null
}

/** Where the teal outline goes: the cursor's tile with nobody picked, the target being picked, and nowhere else (or while it's hidden). */
const outlineTile = (mode: NavalMode, cursor: SeaCursor, aimedAt: Ship | undefined): Tile | null => {
  if (!cursor.shown) return null
  if (mode.kind === 'targeting') return aimedAt?.tile ?? null
  return mode.kind === 'idle' ? cursor.tile : null
}

/**
 * When a fight on deck ends (the battle had a boarding, and now it has none), plays back what
 * happened: the boarding's end, and the rest of the enemy turn if it was theirs. Those events
 * come from the deck's commands, not from an order sent here, so they're picked up this way.
 */
const usePlaybackWhenBoardingEnds = (battle: NavalBattle, playBack: (before: NavalBattle, events: NavalEvent[]) => void): void => {
  // useRef keeps a value between draws without causing a new draw: here, the battle last time
  // (so whether a boarding was on, and the ships as they were before the boarding's end).
  const last = useRef(battle)
  // A ref for playBack too, so the effect below only runs when the battle changes.
  const latestPlayBack = useRef(playBack)
  latestPlayBack.current = playBack
  // useEffect runs after React has drawn, each time the battle changes.
  useEffect(() => {
    if (last.current.boarding && !battle.boarding) latestPlayBack.current(last.current, battle.events)
    last.current = battle
  }, [battle])
}
