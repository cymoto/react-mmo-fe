/**
 * Boarding: sailing alongside and storming the other ship.
 *
 * A ship within BOARDING_RANGE (side by side) can send its riflemen over (n: only when
 * someone picks Board, the player or the pirates' AI). That starts a fight on the boarded
 * ship's deck, played out as a grid battle (see src/battle/boarding/):
 * - the boarders bring their riflemen and their captain,
 * - the defenders bring their riflemen, their crew and their captain.
 * While it's on (battle.boarding), nothing else happens at sea. The deck fight's
 * commands are run by boardingBattle.ts, and when it's over finishBoarding works out
 * what happens to the two ships:
 * - The boarders win (the defenders' captain falls): the ship is taken and switches
 *   sides (n), battered: at most CAPTURED_MAX_RIFLEMEN of the boarders still standing stay
 *   aboard (only if it had a rifleman before), it keeps at most CAPTURED_MAX_CREW of its
 *   sailors still standing, and CAPTURED_HULL_SHARE of its hull (rounded up, at least 1).
 *   It has no captain now, and can't act this turn.
 * - The defenders win (the boarders' captain falls): the boarders are lost, every
 *   rifleman who went over. The defenders keep everyone still standing.
 * Either way the men who fell on deck are gone. A hero captain who falls is only knocked
 * out: they stay their ship's captain (the deck battle's HP never touch the hero).
 *
 * Boarding uses the riflemen, so it needs riflemen who haven't fired this turn, and it
 * ends the boarding ship's turn, even with moves left: its riflemen are over the side and
 * the two ships are lashed together. A wall cannon is on the beach, not a ship, so it
 * can't be boarded.
 *
 * boardingChance is only the pirates' AI's rough guess at its odds (more riflemen than the
 * defenders: better odds), to decide whether to board at all (see enemyTurn.ts).
 */
import { distance } from '../battle/grid'
import type { Battle } from '../battle/battleState'
import { createBoardingBattle, fallenOnDeck, placedOnDeck, type BoardingSetup } from '../battle/boarding/boardingSetup'
import type { Side } from '../battle/units'
import {
  BOARDING_BASE_CHANCE,
  BOARDING_CHANCE_PER_RIFLEMAN,
  BOARDING_MAX_CHANCE,
  BOARDING_MIN_CHANCE,
  BOARDING_RANGE,
  CAPTURED_HULL_SHARE,
  CAPTURED_MAX_CREW,
  CAPTURED_MAX_RIFLEMEN,
} from '../config/naval'
import type { ShipKind } from '../config/port'
import { findShip, opponentOf, shipsOf, withEvent, withLog, withResultChecked, withShip, type NavalBattle } from './navalBattle'
import { canFireRifles } from './rifles'
import { isWallCannon, kindOf } from './shipKinds'
import type { Ship } from './ships'
import { countOf, riflemenCount } from './words'

/** A fight on a ship's deck, going on inside the sea battle. */
export interface Boarding {
  /** The ship whose riflemen went over. */
  boarderId: string
  /** The ship being boarded: the fight is on its deck. */
  targetId: string
  /** The fight on deck: a grid battle like the land battles. */
  battle: Battle
  /**
   * Null when one of the player's ships boarded (on the player's turn). When a pirate boarded
   * on the enemy turn: the enemy ships still to take their turn once it's over ([] if none).
   */
  enemyShipsLeft: string[] | null
}

/** The AI's rough odds that `boarders` riflemen take a ship defended by `defenders` riflemen (see the top of this file). */
export function boardingChance(boarders: number, defenders: number): number {
  const chance = BOARDING_BASE_CHANCE + BOARDING_CHANCE_PER_RIFLEMAN * (boarders - defenders)
  return Math.min(BOARDING_MAX_CHANCE, Math.max(BOARDING_MIN_CHANCE, chance))
}

/** The other side's ships close enough to board (and the ship's riflemen are free to go). Never a wall cannon. */
export function boardingTargets(battle: NavalBattle, ship: Ship): Ship[] {
  if (!canFireRifles(battle, ship)) return []
  return shipsOf(battle, opponentOf(ship.side)).filter((target) => !isWallCannon(target) && distance(ship.tile, target.tile) <= BOARDING_RANGE)
}

/** True while a fight on deck is going on. */
export function isBoarding(battle: NavalBattle): boolean {
  return Boolean(battle.boarding)
}

// ---------------------------------------------------------------------------
// Starting the fight on deck
// ---------------------------------------------------------------------------

/** Boards the target: the fight on its deck starts. Hands back the same battle if it can't. */
export function boardShip(battle: NavalBattle, shipId: string, targetId: string): NavalBattle {
  const ship = findShip(battle, shipId)
  const target = findShip(battle, targetId)
  if (isBoarding(battle) || !ship || !target || !boardingTargets(battle, ship).includes(target)) return battle
  const deck = createBoardingBattle(boardingSetupFor(ship, target))
  const lashed = withShip(battle, { ...ship, riflesFired: true, done: true })
  const started = { ...lashed, boarding: { boarderId: shipId, targetId, battle: deck, enemyShipsLeft: null } }
  const logged = withLog(started, `${ship.name} boards ${target.name}! The fight is on its deck.`)
  const announced = withEvent(logged, { kind: 'boarding', shipId, targetId, from: ship.tile, to: target.tile, outcome: 'starts' })
  // With nobody aboard to fight back (no captain, riflemen or crew), it's over before it starts.
  return deck.result === 'fighting' ? announced : finishBoarding(announced)
}

/** Who goes on deck: the boarders' riflemen (and captain), and the defenders' riflemen and crew (and captain). */
function boardingSetupFor(ship: Ship, target: Ship): BoardingSetup {
  const playerBoards = ship.side === 'player'
  const playerShip = playerBoards ? ship : target
  const pirateShip = playerBoards ? target : ship
  return {
    // A wall cannon is never boarded (see boardingTargets), so the target is a ship.
    deck: kindOf(target) as ShipKind,
    playerBoards,
    player: { riflemen: playerShip.riflemen, crew: playerBoards ? 0 : playerShip.crew, captain: playerShip.captain ?? null },
    pirates: { riflemen: pirateShip.riflemen, crew: playerBoards ? pirateShip.crew : 0 },
  }
}

// ---------------------------------------------------------------------------
// Ending it
// ---------------------------------------------------------------------------

/**
 * Once the fight on deck is won or lost: the ship is taken or the boarders are lost
 * (see the top of this file), the boarding is over, and the sea battle may be won or lost.
 * Hands back the same battle while there's no boarding or the deck fight is still on.
 */
export function finishBoarding(battle: NavalBattle): NavalBattle {
  const boarding = battle.boarding
  const boarder = boarding && findShip(battle, boarding.boarderId)
  const target = boarding && findShip(battle, boarding.targetId)
  if (!boarding || boarding.battle.result === 'fighting' || !boarder || !target) return battle
  const boardersWon = (boarding.battle.result === 'won') === (deckSideOf(boarder) === 'party')
  const after = boardersWon ? taken(battle, boarder, target, boarding.battle) : repelled(battle, boarder, target, boarding.battle)
  const outcome = boardersWon ? 'taken' : 'repelled'
  const ended = withEvent({ ...after, boarding: null }, { kind: 'boarding', shipId: boarder.id, targetId: target.id, from: boarder.tile, to: target.tile, outcome })
  return withResultChecked(ended)
}

/** Which side of the deck fight a ship's people are on: the player's are the party. */
function deckSideOf(ship: Ship): Side {
  return ship.side === 'player' ? 'party' : 'enemy'
}

/** The boarders won: the target changes sides, battered, with a few of the boarders as its new riflemen. */
function taken(battle: NavalBattle, boarder: Ship, target: Ship, deck: Battle): NavalBattle {
  const boardersStanding = boarder.riflemen - fallenOnDeck(deck, deckSideOf(boarder)).riflemen
  const prizeCrew = riflemenLeftAboard(boardersStanding, target)
  const crew = crewLeftAboard(target.crew - fallenOnDeck(deck, deckSideOf(target)).crew)
  const hull = hullLeftAfterBoarding(target)
  let next = withShip(battle, { ...boarder, riflemen: boardersStanding - prizeCrew })
  // It keeps its kind (written down, so an old ship without one doesn't take its new side's default).
  next = withShip(next, { ...target, kind: kindOf(target), side: boarder.side, riflemen: prizeCrew, crew, hull, captain: null, done: true })
  const aboard = `${riflemenCount(prizeCrew)} and ${countOf(crew, 'sailor', 'sailors')} are left aboard, hull down to ${hull}.`
  return withLog(next, `${boarder.name} takes ${target.name}! ${aboard}`)
}

/**
 * How many boarders stay on the captured ship as its riflemen: at most CAPTURED_MAX_RIFLEMEN,
 * none if it had no rifleman before (n), and never more than the boarders still standing.
 */
export function riflemenLeftAboard(boardersStanding: number, target: Ship): number {
  return Math.max(0, Math.min(CAPTURED_MAX_RIFLEMEN, target.riflemen, boardersStanding))
}

/** How many sailors the captured ship keeps: at most CAPTURED_MAX_CREW of those still standing (n). */
export function crewLeftAboard(crewStanding: number): number {
  return Math.max(0, Math.min(CAPTURED_MAX_CREW, crewStanding))
}

/** The captured ship's hull: CAPTURED_HULL_SHARE of what it had, rounded up, and at least 1 so taking it doesn't sink it. */
export function hullLeftAfterBoarding(target: Ship): number {
  return Math.max(1, Math.ceil(target.hull * CAPTURED_HULL_SHARE))
}

/** The defenders held: every boarder who went over is lost, and the defenders lose whoever fell. */
function repelled(battle: NavalBattle, boarder: Ship, target: Ship, deck: Battle): NavalBattle {
  const lost = placedOnDeck(deck, deckSideOf(boarder)).riflemen
  const fallen = fallenOnDeck(deck, deckSideOf(target))
  const boarderAfter = { ...boarder, riflemen: Math.max(0, boarder.riflemen - lost) }
  const targetAfter = { ...target, riflemen: Math.max(0, target.riflemen - fallen.riflemen), crew: Math.max(0, target.crew - fallen.crew) }
  const next = withShip(withShip(battle, boarderAfter), targetAfter)
  return withLog(next, `${target.name} drives off the boarders from ${boarder.name}: ${riflemenCount(lost)} lost.`)
}
