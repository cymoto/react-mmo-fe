/**
 * Who goes on the next trip out, for the Quest board and the Expeditions board alike:
 * your own character, everyone else you could take, and which of them are picked.
 * Your own character always goes on a quest; on an expedition they're picked like anyone
 * else (n: "just click ur character to take em on expeditions like others"), and they start picked.
 * Both boards show the same picker (PartyPicker.tsx) from this, and so does the scouting party
 * picker (expeditions/ScoutingPicker.tsx), which leaves your own character out.
 */
import { useState } from 'react'
import type { GameState } from '../../core/gameState'
import type { Adventurer } from '../../heroes/adventurers'
import { playerHero } from '../../heroes/playerCharacter'
import { captainQuestBlock } from '../../port/captains'
import { isOnQuest, MAX_PARTY } from '../../quests/questRun'
import { scoutingMarkOf } from '../expeditions/scoutingView'
import { partyToSend, startingPicks, stillHired } from './partyPicks'

/** What a board needs to show its party picker and start a trip. */
export interface PartyPicks {
  /** Your own character, or undefined in a game with none yet. */
  you: Adventurer | undefined
  /** Everyone but your own character (they're shown on their own, above the others). */
  others: Adventurer[]
  /** Why an adventurer can't go (a ship's captain, like "Captain of the Gull", or "Scouting"), or null if they can. */
  whyNot: (id: string) => string | null
  /** The picked adventurers' ids (never your own character), minus anyone dismissed (or made a captain) since. */
  party: string[]
  /** Changes who's picked (the picker calls it on every click). */
  setPicked: (party: string[]) => void
  /** True while your own character is going: always on a quest, and while they're picked on an expedition. */
  youGoing: boolean
  /** On an expedition, picks or unpicks your own character; undefined where they always go (or never do). */
  toggleYou: (() => void) | undefined
  /**
   * Who to send to the rules when Start is pressed. For a quest it's the picks (the rules add you);
   * for an expedition it's you first if you're going, then the picks (the rules leave you home if you're not in it).
   */
  partyToSend: string[]
  /** True once anyone at all is going: you, or someone picked. */
  anyoneGoing: boolean
}

/**
 * How a picker picks. `scouting` is for a scouting party (n): you never go, nobody is picked
 * when it opens, and anyone away on the quest or expedition under way can't be picked either.
 * `youOptional` is for an expedition you play yourself (n): your own character is picked like
 * anyone else, starting picked, and clicking them leaves them home.
 */
export interface PartyPickOptions {
  scouting?: boolean
  youOptional?: boolean
}

/**
 * Why an adventurer can't be picked, or null if they can: a ship's captain ("Captain of the Gull"),
 * away with a scouting party or worn out after one ("Scouting" / "Worn out"), or (for a scouting
 * party, which can leave while a quest is under way) away on that quest.
 */
const whyNotPickable = (state: GameState, id: string, scouting: boolean): string | null => {
  if (scouting && isOnQuest(state, id)) return 'On a quest'
  return captainQuestBlock(state, id) ?? scoutingMarkOf(state, id)
}

/**
 * A React hook (a function whose name starts with "use" that keeps screen state between redraws).
 * The picks are only screen state: the rules hear about them when a Start button is pressed, so they aren't saved.
 */
export const usePartyPicks = (state: GameState, { scouting = false, youOptional = false }: PartyPickOptions = {}): PartyPicks => {
  const yourOwn = playerHero(state)
  const others = state.adventurers.filter((adventurer) => adventurer.id !== yourOwn?.id)
  // Your own character goes on every quest, can be picked for an expedition, and never goes with a scouting party.
  const you = scouting ? undefined : yourOwn
  // Whether you're picked, for an expedition (they start picked, since until now they always went).
  const [youPicked, setYouPicked] = useState(true)
  const youGoing = you !== undefined && (!youOptional || youPicked)
  const toggleYou = youOptional && you ? () => setYouPicked(!youPicked) : undefined
  const whyNot = (id: string) => whyNotPickable(state, id, scouting)
  const pickable = others.filter((adventurer) => whyNot(adventurer.id) === null)
  // It starts with everyone picked when they all fit in one party (the function runs once, when the board opens).
  // A scouting party starts with nobody, so you choose who to spare.
  const [picked, setPicked] = useState<string[]>(() => (scouting ? [] : startingPicks(pickable, MAX_PARTY)))
  const party = stillHired(picked, pickable)
  // A quest sends just the picks (the rules always add you); an expedition sends you too when you're going.
  const toSend = youOptional ? partyToSend(party, you?.id, youGoing) : party
  return { you, others, whyNot, party, setPicked, youGoing, toggleYou, partyToSend: toSend, anyoneGoing: youGoing || party.length > 0 }
}
