/**
 * Letters about fights: when raiders ambush a convoy that has troops with it,
 * or attack a village whose troops couldn't beat them off by themselves, a
 * letter comes to the Mail. It names the fight (see map/raids/fights.ts), so the
 * Mail screen can open that fight's battle. When the fight is over, its
 * letter leaves the inbox.
 *
 * Unlike a trade offer, a fight letter never runs out: the fight waits for the player.
 */
import type { FightKind } from '../map/raids/fights'
import { withNewLetter, withoutLetter, type Inbox, type Letter } from './inbox'

export interface FightLetter {
  kind: 'fight'
  /** A short unique id like "m7". */
  id: string
  /** The id of the fight it's about, like "f2". */
  fight: string
  fightKind: FightKind
  /** What the letter says, like "Your convoy from Ashford was ambushed". */
  title: string
  /** When it was sent (milliseconds since 1970). */
  sentAt: number
  /** Whether the player has opened the inbox since it came. */
  read: boolean
}

/** What a new fight letter needs to know. */
export interface FightNews {
  fight: string
  fightKind: FightKind
  /** The name of the convoy's village, or of the village under attack. */
  villageName: string
  sentAt: number
}

/** The letter's words, like "Your convoy from Ashford was ambushed" or "Ashford is under attack". */
export const fightLetterTitle = (kind: FightKind, villageName: string): string => {
  return kind === 'ambush' ? `Your convoy from ${villageName} was ambushed` : `${villageName} is under attack`
}

/** The inbox with a new, unread letter about this fight at the end. */
export const withFightLetter = (inbox: Inbox, news: FightNews): Inbox => {
  return withNewLetter(inbox, (id) => ({
    kind: 'fight',
    id,
    fight: news.fight,
    fightKind: news.fightKind,
    title: fightLetterTitle(news.fightKind, news.villageName),
    sentAt: news.sentAt,
    read: false,
  }))
}

/** The letter about this fight, or undefined if there isn't one. */
export const letterForFight = (inbox: Inbox, fightId: string): FightLetter | undefined => {
  return inbox.letters.find((letter): letter is FightLetter => isFightLetter(letter) && letter.fight === fightId)
}

/** The inbox without the letter about this fight (its fight is over). */
export const withoutFightLetter = (inbox: Inbox, fightId: string): Inbox => {
  const letter = letterForFight(inbox, fightId)
  return letter ? withoutLetter(inbox, letter.id) : inbox
}

/** True for a letter about a fight. */
export const isFightLetter = (letter: Letter): letter is FightLetter => {
  return letter.kind === 'fight'
}
