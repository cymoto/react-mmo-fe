/**
 * Letters from scouting parties (n): when a party sent on an expedition without you gets back (see
 * quests/expeditions/scouting/), a letter comes to the Mail naming the heroes, how it went and what
 * came home, with one line about the place from expeditions.json (no AI text).
 *
 * The letter is only news: it has no buttons. The Mail keeps the newest SCOUTING_LETTERS_KEPT of
 * them (src/config/scoutingParties.ts), so they don't pile up forever.
 */
import { SCOUTING_LETTERS_KEPT } from '../config/scoutingParties'
import type { ResourceKind } from '../map/resources'
import type { ScoutingOutcome } from '../quests/expeditions/scouting/scoutingTypes'
import { withNewLetter, withoutLetter, type Inbox, type Letter } from './inbox'

export interface ScoutingLetter {
  kind: 'scouting'
  /** A short unique id like "m7". */
  id: string
  /** The letter's heading, like "Your scouting party is back from the fletcher’s wood". */
  title: string
  /** What it says, one line each: who went, how it went, what came home, and the place. */
  lines: string[]
  outcome: ScoutingOutcome
  /** The resource the trip was for, and how much of it came home (0 after a failure). */
  resource: ResourceKind
  amount: number
  /** When it was sent (milliseconds since 1970). */
  sentAt: number
  /** Whether the player has opened the inbox since it came. */
  read: boolean
}

/** What a new scouting letter needs to know: everything but its id and whether it's been read. */
export type ScoutingNews = Omit<ScoutingLetter, 'kind' | 'id' | 'read'>

/** True for a letter from a scouting party. */
export const isScoutingLetter = (letter: Letter): letter is ScoutingLetter => {
  return letter.kind === 'scouting'
}

/** The inbox with a new, unread scouting letter at the end, and the oldest scouting letters gone past the few it keeps. */
export const withScoutingLetter = (inbox: Inbox, news: ScoutingNews): Inbox => {
  const added = withNewLetter(inbox, (id) => ({ kind: 'scouting', id, ...news, read: false }))
  return withoutOldScoutingLetters(added)
}

/** The inbox without its oldest scouting letters, once there are more than SCOUTING_LETTERS_KEPT. */
const withoutOldScoutingLetters = (inbox: Inbox): Inbox => {
  const scouting = inbox.letters.filter(isScoutingLetter)
  const tooOld = scouting.slice(0, Math.max(0, scouting.length - SCOUTING_LETTERS_KEPT))
  return tooOld.reduce((left, letter) => withoutLetter(left, letter.id), inbox)
}
