/**
 * The party picker's list of who's going on the next quest, as plain
 * functions on a list of adventurer ids. The Quest board keeps the list in
 * screen state (useState); these work out the next list.
 */
import type { Adventurer } from '../../heroes/adventurers'

/** Takes the adventurer out of the party if they're in it, or adds them at the end if not. */
export const togglePick = (party: string[], id: string): string[] => {
  return party.includes(id) ? party.filter((picked) => picked !== id) : [...party, id]
}

/** Only the picks who are still hired (anyone dismissed since being picked drops out), in the order picked. */
export const stillHired = (party: string[], adventurers: Adventurer[]): string[] => {
  return party.filter((id) => adventurers.some((adventurer) => adventurer.id === id))
}

/**
 * Who's picked when the quest board opens: everyone, if they all fit in one party
 * (you can still take anyone out); nobody, if there are more, so you choose.
 */
export const startingPicks = (adventurers: Adventurer[], maxParty: number): string[] => {
  return adventurers.length <= maxParty ? adventurers.map((adventurer) => adventurer.id) : []
}

/**
 * The party to send to the rules for an expedition, where your own character (`youId`) is picked
 * like anyone else: them first when they're going (`youGoing`), then the others picked.
 * With no character of your own yet, just the picks.
 */
export const partyToSend = (picked: string[], youId: string | undefined, youGoing: boolean): string[] => {
  return youId !== undefined && youGoing ? [youId, ...picked] : picked
}
