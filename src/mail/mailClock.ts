/**
 * The mail clock: works out the mail that came between the last time it ran and now.
 *
 * Every half hour on the game's clock (TRADE_OFFER_EVERY_MS), offers that
 * have run out are taken back, then another kingdom may send a new trade
 * offer, unless the inbox already has MAX_OPEN_TRADE_OFFERS waiting.
 *
 * Like the world clock (map/worldClock/worldClock.ts), it walks from one half hour to
 * the next, so running it once for 6 hours gives the same mail as running
 * it every second for 6 hours. It rolls the inbox's own seeded dice.
 * (After a week away that's a few hundred half hours, which is still quick.)
 */
import { MAX_OPEN_TRADE_OFFERS, TRADE_OFFER_CHANCE, TRADE_OFFER_EVERY_MS } from '../config/mail'
import type { GameState } from '../core/gameState'
import { SeededDice } from '../core/random'
import { isTradeOffer, withNewLetter, withoutExpired, type Inbox } from './inbox'
import { rollTradeOffer } from './tradeOffers'

/** The game after the mail has been worked out up to `now`. Nothing changes if `now` isn't after the mail's clock. */
export const advanceMail = (state: GameState, now: number): GameState => {
  const inbox = state.mail
  if (now <= inbox.clock) return state
  const dice = new SeededDice(inbox.seed)
  let result = inbox
  for (const time of offerTimesBetween(inbox.clock, now)) {
    // Old offers leave first, so they make room for a new one at the same moment.
    result = maybeNewOffer(withoutExpired(result, time), time, dice)
  }
  result = withoutExpired(result, now)
  // The seed the dice end on is saved, so the next run carries on the same rolls.
  return { ...state, mail: { ...result, clock: now, seed: dice.seed } }
}

/** Every offer time (each whole half hour) after `from`, up to and including `until`. */
const offerTimesBetween = (from: number, until: number): number[] => {
  const times: number[] = []
  for (let time = firstOfferTimeAfter(from); time <= until; time += TRADE_OFFER_EVERY_MS) times.push(time)
  return times
}

/** The first whole half hour (a multiple of TRADE_OFFER_EVERY_MS) strictly after `time`. */
const firstOfferTimeAfter = (time: number): number => {
  return (Math.floor(time / TRADE_OFFER_EVERY_MS) + 1) * TRADE_OFFER_EVERY_MS
}

/**
 * Another kingdom may send an offer at `time`, if the inbox has room for
 * another trade offer (letters about fights don't count).
 * A full inbox rolls no dice, so it doesn't use up a roll.
 */
const maybeNewOffer = (inbox: Inbox, time: number, dice: SeededDice): Inbox => {
  if (inbox.letters.filter(isTradeOffer).length >= MAX_OPEN_TRADE_OFFERS) return inbox
  if (dice.next() >= TRADE_OFFER_CHANCE) return inbox
  return withNewLetter(inbox, (id) => rollTradeOffer(dice, id, time))
}
