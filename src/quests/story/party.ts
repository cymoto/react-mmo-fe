/**
 * The party on a quest, as the story sees it: each member's name, their stats
 * with the quest's bonuses added, and their quest HP. Also the words for the
 * party's blanks in story text ({voters}, {voter}, {best_FAI} and friends).
 */
import { findAdventurer, type Adventurer } from '../../heroes/adventurers'
import { STAT_NAMES, type StatName, type Stats } from '../../heroes/stats'
import { statsWithAmulet } from '../../gear/amulets'
import { heroMaxHp } from '../../gear/gear'
import type { StoryContext } from './context'
import type { Words } from './fillBlanks'
import { nameList } from './nameList'
import { bestNameFor, STAT_CODES } from './statCodes'

export interface PartyMember {
  id: string
  name: string
  /** Their stats plus their amulet's points and anything events gave or took this quest, never below 0. */
  stats: Stats
  hp: number
  maxHp: number
}

/** What a party blank says if the party is somehow empty. */
const NOBODY = 'The party'

/** The party members in the order they were picked. An id that isn't hired (any more) is skipped. */
export function partyMembers(ctx: StoryContext): PartyMember[] {
  const members: PartyMember[] = []
  for (const id of ctx.run.party) {
    const adventurer = findAdventurer(ctx.roster, id)
    if (adventurer) members.push(memberOnTheQuest(adventurer, ctx))
  }
  return members
}

/** One adventurer as the story sees them: stats with their amulet and the quest's bonus, and HP on the quest. */
function memberOnTheQuest(adventurer: Adventurer, ctx: StoryContext): PartyMember {
  const id = adventurer.id
  return {
    id,
    name: adventurer.name,
    stats: withBonus(statsWithAmulet(adventurer), ctx.run.statBonus[id] ?? {}),
    hp: ctx.run.hp[id] ?? 0,
    maxHp: heroMaxHp(adventurer),
  }
}

/** Stats with a quest bonus added to each, never below 0. */
function withBonus(stats: Stats, bonus: Partial<Stats>): Stats {
  const result = { ...stats }
  for (const name of STAT_NAMES) {
    result[name] = Math.max(0, stats[name] + (bonus[name] ?? 0))
  }
  return result
}

/** The member with the highest of that stat (the first one picked wins a tie), or undefined for an empty party. */
export function bestAt(members: readonly PartyMember[], stat: StatName): PartyMember | undefined {
  let best: PartyMember | undefined
  for (const member of members) {
    if (!best || member.stats[stat] > best.stats[stat]) best = member
  }
  return best
}

/**
 * The words for the party's blanks:
 * {voters} is everyone in the party ("Mira, Bram and Tess"), because you choose for all of them;
 * {voter} is one member picked at random with the quest's dice (there's no party leader, so pick
 * order never matters); {best_FAI} and friends name whoever is best at that stat.
 * The {best_...} blanks stand where Quest's text named a class, like "The Cleric".
 */
export function partyWords(ctx: StoryContext): Words {
  const members = partyMembers(ctx)
  const words: Words = { voters: partyNames(members), voter: randomName(members, ctx) }
  for (const [code, stat] of Object.entries(STAT_CODES)) {
    words[bestNameFor(code)] = bestAt(members, stat)?.name ?? NOBODY
  }
  return words
}

/** One member's name, picked with the quest's dice. */
function randomName(members: readonly PartyMember[], ctx: StoryContext): string {
  return members.length === 0 ? NOBODY : ctx.dice.pickFrom(members).name
}

/** Everyone's names, like "Mira, Bram and Tess", or NOBODY for an empty party. */
function partyNames(members: readonly PartyMember[]): string {
  return members.length === 0 ? NOBODY : nameList(members.map((member) => member.name))
}
