/**
 * The end of a boarding: once the fight on deck is won or lost, the boarded ship
 * is taken or the boarders are lost (see the top of boarding.ts for the rules, and
 * src/config/naval.ts for the CAPTURED_ numbers). boardingBattle.ts calls
 * finishBoarding after every command on deck.
 */
import type { Battle } from '../../battle/battleState'
import { fallenOnDeck, placedOnDeck } from '../../battle/boarding/boardingSetup'
import { defaultCaptainUnit } from '../../battle/boarding/deckCrew'
import type { Side } from '../../battle/units'
import { CAPTURED_HULL_SHARE, CAPTURED_MAX_CREW, CAPTURED_MAX_RIFLEMEN } from '../../config/naval'
import { findShip, withEvent, withLog, withResultChecked, withShip, type NavalBattle } from '../navalBattle'
import { kindOf } from '../shipKinds'
import type { Ship } from '../ships'
import { countOf, riflemenCount } from '../words'

/**
 * Once the fight on deck is won or lost: the ship is taken or the boarders are lost
 * (see the top of this file), the boarding is over, and the sea battle may be won or lost.
 * Hands back the same battle while there's no boarding or the deck fight is still on.
 */
export const finishBoarding = (battle: NavalBattle): NavalBattle => {
  const boarding = battle.boarding
  const boarder = boarding && findShip(battle, boarding.boarderId)
  const target = boarding && findShip(battle, boarding.targetId)
  if (!boarding || boarding.battle.result === 'fighting' || !boarder || !target) return battle
  return endBoarding(withCaptainsItemsFromDeck(battle, boarding.battle), boarding.battle)
}

/** The boarding's end (the deck fight is won or lost): the ship is taken or the boarders lost, and the boarding is over. */
const endBoarding = (battle: NavalBattle, deck: Battle): NavalBattle => {
  const boarding = battle.boarding!
  const boarder = findShip(battle, boarding.boarderId)!
  const target = findShip(battle, boarding.targetId)!
  const boardersWon = (deck.result === 'won') === (deckSideOf(boarder) === 'party')
  const after = boardersWon ? taken(battle, boarder, target, deck) : repelled(battle, boarder, target, deck)
  const outcome = boardersWon ? 'taken' : 'repelled'
  const ended = withEvent({ ...after, boarding: null }, { kind: 'boarding', shipId: boarder.id, targetId: target.id, from: boarder.tile, to: target.tile, outcome })
  return withResultChecked(ended)
}

/**
 * Every ship's captain who fought on deck takes back aboard what's left of their items (a potion
 * drunk on deck is gone for good), so a second boarding in the same sea battle doesn't give it back.
 */
const withCaptainsItemsFromDeck = (battle: NavalBattle, deck: Battle): NavalBattle => {
  const ships = battle.ships.map((ship) => {
    const onDeck = ship.captain ? deck.units.find((unit) => unit.id === ship.captain!.id) : undefined
    return onDeck && ship.captain ? { ...ship, captain: { ...ship.captain, items: onDeck.items } } : ship
  })
  return { ...battle, ships }
}

/** Which side of the deck fight a ship's people are on: the player's are the party. */
const deckSideOf = (ship: Ship): Side => {
  return ship.side === 'player' ? 'party' : 'enemy'
}

/** The boarders won: the target changes sides, battered, with a few of the boarders as its new riflemen. */
const taken = (battle: NavalBattle, boarder: Ship, target: Ship, deck: Battle): NavalBattle => {
  const boardersStanding = boarder.riflemen - fallenOnDeck(deck, deckSideOf(boarder)).riflemen
  const prizeCrew = riflemenLeftAboard(boardersStanding, target)
  const crew = crewLeftAboard(target.crew - fallenOnDeck(deck, deckSideOf(target)).crew)
  const hull = hullLeftAfterBoarding(target)
  let next = withShip(battle, { ...boarder, riflemen: boardersStanding - prizeCrew })
  // It keeps its kind (written down, so an old ship without one doesn't take its new side's default).
  const captain = prizeCaptain(boarder.side, target)
  next = withShip(next, { ...target, kind: kindOf(target), side: boarder.side, riflemen: prizeCrew, crew, hull, captain, done: true })
  const aboard = `${riflemenCount(prizeCrew)} and ${countOf(crew, 'sailor', 'sailors')} are left aboard, hull down to ${hull}.`
  return withLog(next, `${boarder.name} takes ${target.name}! ${aboard}`)
}

/**
 * Who captains a ship once it's taken: a ship the player takes has no hero aboard, so it sails
 * with the default captain (see deckCrew.ts); the pirates always have their Pirate Captain, so
 * a ship they take keeps none of its own (and its hero, if it had one, is freed).
 */
const prizeCaptain = (newSide: Ship['side'], target: Ship): Ship['captain'] => {
  return newSide === 'player' ? defaultCaptainUnit(target.id) : null
}

/**
 * How many boarders stay on the captured ship as its riflemen: at most CAPTURED_MAX_RIFLEMEN,
 * none if it had no rifleman before (n), and never more than the boarders still standing.
 */
export const riflemenLeftAboard = (boardersStanding: number, target: Ship): number => {
  return Math.max(0, Math.min(CAPTURED_MAX_RIFLEMEN, target.riflemen, boardersStanding))
}

/** How many sailors the captured ship keeps: at most CAPTURED_MAX_CREW of those still standing (n). */
export const crewLeftAboard = (crewStanding: number): number => {
  return Math.max(0, Math.min(CAPTURED_MAX_CREW, crewStanding))
}

/** The captured ship's hull: CAPTURED_HULL_SHARE of what it had, rounded up, and at least 1 so taking it doesn't sink it. */
export const hullLeftAfterBoarding = (target: Ship): number => {
  return Math.max(1, Math.ceil(target.hull * CAPTURED_HULL_SHARE))
}

/** The defenders held: every boarder who went over is lost, and the defenders lose whoever fell. */
const repelled = (battle: NavalBattle, boarder: Ship, target: Ship, deck: Battle): NavalBattle => {
  const lost = placedOnDeck(deck, deckSideOf(boarder)).riflemen
  const fallen = fallenOnDeck(deck, deckSideOf(target))
  const boarderAfter = { ...boarder, riflemen: Math.max(0, boarder.riflemen - lost) }
  const targetAfter = { ...target, riflemen: Math.max(0, target.riflemen - fallen.riflemen), crew: Math.max(0, target.crew - fallen.crew) }
  const next = withShip(withShip(battle, boarderAfter), targetAfter)
  return withLog(next, `${target.name} drives off the boarders from ${boarder.name}: ${riflemenCount(lost)} lost.`)
}
