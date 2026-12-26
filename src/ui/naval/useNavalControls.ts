/**
 * useNavalControls: what the player is doing on the sea battle screen
 * (NavalBattleView.tsx) right now, and what each click and mouse move means.
 * Screen state only: the rules only hear about finished orders (send).
 *
 * It keeps the picked ship, the order waiting for a target, the gold arrow
 * and the events being played back, and hands the view what to draw and
 * what to call.
 */
import { useEffect, useRef, useState } from 'react'
import { sameTile, tileKey, type Tile } from '../../battle/grid'
import type { NavalCommand } from '../../naval/commands'
import type { NavalEvent } from '../../naval/events'
import { nextShipArrow, reachableTiles, shipReachable } from '../../naval/movement'
import { findShip, shipAt, type NavalBattle } from '../../naval/navalBattle'
import { shipOptions, type ShipOptions } from '../../naval/shipOptions'
import type { Ship } from '../../naval/ships'
import type { Order } from './ShipPanel'

export interface NavalControls {
  /** The id of the ship clicked last, or null. */
  selectedId: string | null
  /** The ship clicked last (yours or an enemy's), if any. */
  selected: Ship | undefined
  /** Its orders, when it's one of yours. */
  options: ShipOptions | null
  /** The order waiting for a target to be clicked (when it has more than one). */
  aim: Order | null
  /** True while events play back or the battle is over: orders and End turn wait. */
  busy: boolean
  /** Tiles your picked ship can sail to with its moves left (none while aiming). */
  reachable: Tile[]
  /** Ships the aimed order can be used on (red). */
  targets: Ship[]
  /** The side of your ship a broadside is being aimed from, to light up its band. */
  band: { ship: Ship; side: 'port' | 'starboard' } | null
  /** The gold arrow, tile by tile (empty when not steering). */
  arrow: Tile[]
  /** The events still to play back, the first one showing. */
  playing: NavalEvent[]
  hoverTile: (tile: Tile) => void
  clickTile: (tile: Tile) => void
  giveOrder: (order: Order) => void
  cancelAim: () => void
  /** The picked ship is done for this turn (its Done button). */
  finishShip: () => void
  endTurn: () => void
  /** The event showing has finished playing: go on to the next. */
  nextEvent: () => void
}

export function useNavalControls(battle: NavalBattle, send: (command: NavalCommand) => NavalBattle | null): NavalControls {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  // The order waiting for a target to be clicked (when it has more than one).
  const [aim, setAim] = useState<Order | null>(null)
  // The gold arrow: the course the picked ship would sail, starting on its tile.
  const [arrow, setArrow] = useState<Tile[]>([])
  // What's being played back now: the last order's events, first one showing.
  const [playing, setPlaying] = useState<NavalEvent[]>([])

  usePlaybackWhenBoardingEnds(battle, setPlaying)

  const selected = selectedId ? findShip(battle, selectedId) : undefined
  const mine = selected?.side === 'player' ? selected : undefined
  const options = mine ? shipOptions(battle, mine) : null
  const busy = playing.length > 0 || battle.result !== null

  /** Sends an order to the rules, starts playing back what it did, and clears the aim and the arrow. */
  const run = (command: NavalCommand) => {
    const next = send(command)
    if (next && next !== battle) setPlaying(next.events)
    setAim(null)
    setArrow([])
  }

  // The arrow only shows while one of your ships is picked and no order is being aimed.
  const steering = mine && !aim && !busy ? mine : undefined

  /** The mouse moved onto a tile: the arrow grows to it, shrinks back to it, or stays (see nextShipArrow). */
  const hoverTile = (tile: Tile) => {
    if (!steering) return
    setArrow(nextShipArrow(battle, steering, arrowStartingOn(arrow, steering), tile))
  }

  /** An order button: fire straight away at the only target, or light up the targets to pick from. */
  const giveOrder = (order: Order) => {
    if (!mine || !options) return
    const targets = targetsFor(options, order)
    if (targets.length === 1) run(orderCommand(mine, order, targets[0]))
    else setAim(order)
  }

  // The ships the aimed order can be used on (red), or none when no order is aimed.
  const targets = mine && options && aim ? targetsFor(options, aim) : []

  /** A click on the sea: use the aimed order on a lit-up target, pick a ship, or sail the picked one there. */
  const clickTile = (tile: Tile) => {
    if (busy) return
    const ship = shipAt(battle, tile)
    if (mine && aim && ship && targets.includes(ship)) return run(orderCommand(mine, aim, ship))
    if (ship) return pick(ship.id)
    const sail = steering ? sailCommand(battle, steering, arrow, tile) : null
    if (sail) run(sail)
  }

  const pick = (id: string) => {
    setSelectedId(id)
    setAim(null)
    setArrow([])
  }

  const finishShip = () => {
    if (mine && !busy) run({ kind: 'finishShip', shipId: mine.id })
  }

  const endTurn = () => {
    setSelectedId(null)
    run({ kind: 'endTurn' })
  }

  return {
    selectedId,
    selected,
    options,
    aim,
    busy,
    reachable: mine && !aim ? reachableTiles(battle, mine) : [],
    targets,
    band: mine && (aim === 'port' || aim === 'starboard') ? { ship: mine, side: aim } : null,
    arrow: steering ? arrow : [],
    playing,
    hoverTile,
    clickTile,
    giveOrder,
    cancelAim: () => setAim(null),
    finishShip,
    endTurn,
    nextEvent: () => setPlaying(playing.slice(1)),
  }
}

/**
 * When a fight on deck ends (the battle had a boarding, and now it has none), plays back what
 * happened: the boarding's end, and the rest of the enemy turn if it was theirs. Those events
 * come from the deck's commands, not from an order sent here, so they're picked up this way.
 */
function usePlaybackWhenBoardingEnds(battle: NavalBattle, setPlaying: (events: NavalEvent[]) => void): void {
  // useRef keeps a value between draws without causing a new draw: here, whether a boarding was on last time.
  const wasBoarding = useRef(Boolean(battle.boarding))
  // useEffect runs after React has drawn, each time the battle changes.
  useEffect(() => {
    const boardingNow = Boolean(battle.boarding)
    if (wasBoarding.current && !boardingNow) setPlaying(battle.events)
    wasBoarding.current = boardingNow
  }, [battle, setPlaying])
}

/** The arrow if it starts on the ship's tile; otherwise (a new ship, or it has just sailed a leg) a fresh arrow at its bow. */
function arrowStartingOn(arrow: Tile[], ship: Ship): Tile[] {
  return arrow.length > 0 && sameTile(arrow[0], ship.tile) ? arrow : [ship.tile]
}

/**
 * The order to sail along the arrow, if it ends on the tile. Otherwise (a tap with no
 * mouse moving first) it tries growing the arrow to the tile, and failing that takes
 * the shortest course there from the ship. Null when the ship can't get there.
 */
function sailCommand(battle: NavalBattle, ship: Ship, arrow: Tile[], tile: Tile): NavalCommand | null {
  const grown = nextShipArrow(battle, ship, arrowStartingOn(arrow, ship), tile)
  const endsThere = sameTile(grown[grown.length - 1], tile)
  const path = endsThere ? grown : shipReachable(battle, ship).get(tileKey(tile))
  return path && path.length > 1 ? { kind: 'move', shipId: ship.id, path } : null
}

/** The command for an order button used on a target: rifles, boarding, or a broadside from one side. */
function orderCommand(ship: Ship, order: Order, target: Ship): NavalCommand {
  if (order === 'rifles') return { kind: 'rifles', shipId: ship.id, targetId: target.id }
  if (order === 'board') return { kind: 'board', shipId: ship.id, targetId: target.id }
  return { kind: 'broadside', shipId: ship.id, side: order, targetId: target.id }
}

/** The targets for an order, from the ship's options. */
function targetsFor(options: ShipOptions, order: Order): Ship[] {
  return order === 'board' ? options.board.map((option) => option.ship) : options[order]
}
