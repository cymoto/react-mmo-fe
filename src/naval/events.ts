/**
 * What happened in the last command, for the screen to play back: a broadside's
 * cannonballs, a rifle volley's card, a boarding starting or ending. The rules write these into
 * battle.events; each new command starts the list afresh (see commands.ts).
 * The tiles are where the ships were at that moment, so the screen can draw the
 * shot even if the ship has since sailed on or sunk.
 */
import type { Tile } from '../battle/grid'
import type { Broadside, NavalSide } from './ships'

/** How a volley of musket shots went (see rifles.ts). */
export interface VolleyResult {
  shots: number
  hits: number
  riflemenKilled: number
  crewKilled: number
}

export interface BroadsideEvent {
  kind: 'broadside'
  shipId: string
  targetId: string
  side: Broadside
  from: Tile
  to: Tile
  /** How many cannons fired, and how many of them hit. */
  cannons: number
  hits: number
  damage: number
  sunk: boolean
}

export interface RifleEvent {
  kind: 'rifles'
  shipId: string
  targetId: string
  shooterName: string
  targetName: string
  /** Which side the shooter was on, so the card can colour the decks. */
  shooterSide: NavalSide
  /** Riflemen on each ship before anyone fired, so the card can draw them all standing first. */
  shooterRiflemen: number
  targetRiflemen: number
  volley: VolleyResult
  /** The target's survivors shooting back, or null when nobody could. */
  reply: VolleyResult | null
}

/**
 * A boarding: it starts (the fight on deck comes next), or it's over, with the ship
 * taken by the boarders or the boarders lost.
 */
export interface BoardingEvent {
  kind: 'boarding'
  shipId: string
  targetId: string
  from: Tile
  to: Tile
  outcome: 'starts' | 'taken' | 'repelled'
}

export type NavalEvent = BroadsideEvent | RifleEvent | BoardingEvent
