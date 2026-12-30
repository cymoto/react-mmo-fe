/**
 * Letters about naval fights (see port/raids/navalFights.ts): pirates stopped a trade
 * trip at sea, or are raiding the port, and the player has to fight it out. The
 * letter names the fight, so the Mail screen can open its battle. When the fight
 * is over, its letter leaves the inbox. Like a garrison fight's letter, it never runs out.
 */
import type { NavalFightKind } from '../port/raids/navalFights'
import { withNewLetter, withoutLetter, type Inbox, type Letter } from './inbox'

export interface NavalFightLetter {
  kind: 'navalFight'
  /** A short unique id like "m7". */
  id: string
  /** The id of the naval fight it's about, like "n2". */
  fight: string
  fightKind: NavalFightKind
  /** What the letter says, like "Pirates stopped your trade trip at sea". */
  title: string
  sentAt: number
  read: boolean
}

/** What a new naval fight letter needs to know. */
export interface NavalFightNews {
  fight: string
  fightKind: NavalFightKind
  sentAt: number
}

/** The letter's words. */
export const navalFightLetterTitle = (kind: NavalFightKind): string => {
  return kind === 'seaFight' ? 'Pirates stopped your trade trip at sea' : 'Pirates are raiding the port'
}

/** The inbox with a new, unread letter about this naval fight at the end. */
export const withNavalFightLetter = (inbox: Inbox, news: NavalFightNews): Inbox => {
  return withNewLetter(inbox, (id) => ({ kind: 'navalFight', id, fight: news.fight, fightKind: news.fightKind, title: navalFightLetterTitle(news.fightKind), sentAt: news.sentAt, read: false }))
}

/** The letter about this naval fight, or undefined. */
export const letterForNavalFight = (inbox: Inbox, fightId: string): NavalFightLetter | undefined => {
  return inbox.letters.find((letter): letter is NavalFightLetter => isNavalFightLetter(letter) && letter.fight === fightId)
}

/** The inbox without the letter about this naval fight (its fight is over). */
export const withoutNavalFightLetter = (inbox: Inbox, fightId: string): Inbox => {
  const letter = letterForNavalFight(inbox, fightId)
  return letter ? withoutLetter(inbox, letter.id) : inbox
}

/** True for a letter about a naval fight. */
export const isNavalFightLetter = (letter: Letter): letter is NavalFightLetter => {
  return letter.kind === 'navalFight'
}
