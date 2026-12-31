/**
 * The inbox: the player's mail.
 *
 * A letter is a trade offer from another kingdom (see tradeOffers.ts), or
 * news of a fight: an ambushed convoy or a village under attack (see
 * fightLetters.ts), or pirates at sea or at the port (see navalFightLetters.ts), or news from a
 * scouting party that got back (see scoutingLetters.ts). Each letter has a `kind` that says which.
 *
 * The inbox keeps its own clock and its own seed:
 * - The clock says how far the mail has been worked out (see mailClock.ts).
 * - The seed is for the mail's own seeded dice. Mail rolls apart from the rest
 *   of the game, so adding mail didn't change how the inn, quests or map roll.
 */
import type { FightLetter } from './fightLetters'
import type { NavalFightLetter } from './navalFightLetters'
import type { ScoutingLetter } from './scoutingLetters'
import type { TradeOffer } from './tradeOffers'

/**
 * One piece of mail: a trade offer, a letter about a garrison fight, one about a naval fight at the port,
 * or news from a scouting party (see scoutingLetters.ts). Check `kind` (or use isTradeOffer) to tell them apart.
 */
export type Letter = TradeOffer | FightLetter | NavalFightLetter | ScoutingLetter

export interface Inbox {
  /** The letters, oldest first. */
  letters: Letter[]
  /** The number used for the next letter's id ("m1", "m2"...), so every id is different. */
  nextLetterNumber: number
  /** The moment (milliseconds since 1970) the mail has been worked out up to. */
  clock: number
  /** The mail's own seeded dice seed (see random.ts). */
  seed: number
}

/** An empty inbox whose clock starts at `now`. (`>>> 0` turns the seed into a whole number from 0 up, the kind the dice use.) */
export const newInbox = (now: number, seed: number): Inbox => {
  return { letters: [], nextLetterNumber: 1, clock: now, seed: seed >>> 0 }
}

/** How many letters haven't been read yet (shown on the Mail tab, like "Mail (2)"). */
export const unreadCount = (inbox: Inbox): number => {
  return inbox.letters.filter((letter) => !letter.read).length
}

/** The inbox with every letter marked as read. */
export const markAllRead = (inbox: Inbox): Inbox => {
  return { ...inbox, letters: inbox.letters.map((letter) => ({ ...letter, read: true })) }
}

/** The letter with this id, or undefined if it isn't in the inbox. */
export const findLetter = (inbox: Inbox, id: string): Letter | undefined => {
  return inbox.letters.find((letter) => letter.id === id)
}

/** The inbox without the letter with this id. */
export const withoutLetter = (inbox: Inbox, id: string): Inbox => {
  return { ...inbox, letters: inbox.letters.filter((letter) => letter.id !== id) }
}

/** The inbox without the offers that have run out by `time` (an offer that runs out exactly at `time` is gone). Fight letters never run out. */
export const withoutExpired = (inbox: Inbox, time: number): Inbox => {
  return { ...inbox, letters: inbox.letters.filter((letter) => !isTradeOffer(letter) || letter.expiresAt > time) }
}

/** True for a trade offer from another kingdom. */
export const isTradeOffer = (letter: Letter): letter is TradeOffer => {
  return letter.kind === 'trade'
}

/** The trade offer with this id, or undefined if there's no such letter or it isn't a trade offer. */
export const findTradeOffer = (inbox: Inbox, id: string): TradeOffer | undefined => {
  const letter = findLetter(inbox, id)
  return letter && isTradeOffer(letter) ? letter : undefined
}

/** The inbox with a new letter at the end (newest last). `makeLetter` is given the new letter's id, like "m4". */
export const withNewLetter = (inbox: Inbox, makeLetter: (id: string) => Letter): Inbox => {
  const letter = makeLetter(`m${inbox.nextLetterNumber}`)
  return { ...inbox, letters: [...inbox.letters, letter], nextLetterNumber: inbox.nextLetterNumber + 1 }
}
