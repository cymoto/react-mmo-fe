/**
 * The shapes of the story content in src/quests/story/data/ (events.json and pieces.json).
 *
 * The format comes from n's Godot game Quest (cymoto/quest, data/story/EVENT_FORMAT.md).
 * A quest stop is one "event": a little scene with a title, some text and 1 to 4 choices.
 * Picking a choice runs its list of "steps": plain text is narration, and an
 * object like { "heal": 15, "to": "party" } is an effect (see effects.ts).
 */

/** One step of a choice's outcome: narration text, or an effect object like { "hurt": 5 }. */
export type Step = string | Record<string, unknown>

/** A condition like { "stat": "FAI", "atLeast": 5 } (see conditions.ts). */
export type Condition = string | Record<string, unknown>

export interface StoryChoice {
  /** The button text, like "Help him". */
  label: string
  /** How the choice approaches things, like "mercy" or "sneaky". The first one is its main approach. */
  tags?: string[]
  /** The choice only shows when this condition is true, like needing Faith 5. */
  requires?: Condition
  /** What happens when you pick it. */
  chosen?: Step[]
  /**
   * What happens to party members who voted for it but lost the vote.
   * In single player you make every choice, so this never runs. It's kept for multiplayer.
   */
  outvoted?: Step[]
}

export interface StoryEvent {
  id: string
  title: string
  text: string
  /** The name of its picture, like "wolves" (the screens find it in public/art/events/). "" for none. */
  image: string
  /** A line on what the party notices, shown before the choices. "" for none. */
  setup: string
  /** A line after the outcome, whatever was chosen, as the party moves on. "" for none. */
  aftermath: string
  /** "obstacle" must be dealt with; a "discovery" can be left alone. */
  kind: 'obstacle' | 'discovery'
  /** What's in the event, like "undead" or "treasure". */
  tags: string[]
  /** Location tags the place must have, like "water". */
  needs: string[]
  /** Location tags the place must not have. */
  forbids: string[]
  /** How likely it is to be picked: 2 is twice as likely as 1, and 0 turns it off. */
  weight: number
  /** Look-alike events share a twin group, and a quest meets at most one of each group. */
  twin?: string
  /** The event only comes up for a party where this is true. */
  requires?: Condition
  /**
   * Which bosses the event is for: villain names (like "Naeruhn"), villain tags
   * (like "dragon"), or "any". Missing means any boss (see forVillain.ts).
   */
  bosses?: string[]
  /**
   * The minion family the event is about, like "skeletons" or "drakes". It only
   * comes up for villains whose quests use that family. Missing means no family:
   * the event suits every villain.
   */
  family?: string
  /**
   * Expeditions only (see src/quests/expeditions/): the event is a site, and this is what could be
   * inside it, by a name from "insides" in expeditions.json with a weight (1 when left out), rolled in secret.
   */
  site?: SiteChance[]
  /** Expeditions only: the haul event at the last stop of a trip for this resource, like "copper". */
  haulFor?: string
  /** On an expedition for one of these resources, the event is likelier (see forResourceBoost in expeditions.json). */
  expeditionFor?: string[]
  choices: StoryChoice[]
}

/** One thing that could be inside an expedition site, and how likely it is. */
export interface SiteChance {
  inside: string
  weight?: number
}

/** The words that fill a location's blanks: {spot}, {path} and {cover}. */
export interface LocationWords {
  spot: string[]
  path: string[]
  cover: string[]
}

/** Where a stop happens, like a forest or a graveyard. */
export interface Location {
  id: string
  /** How often it comes up compared with others that fit. */
  weight: number
  tags: string[]
  words: LocationWords
}

/** A choice any event can get when the scene fits, like "Leave it be" for every discovery. */
export interface SharedRule extends StoryChoice {
  id: string
  needs?: string[]
  forbids?: string[]
}

/** Everything the loader read from the content files, checked and ready to use. */
export interface StoryLibrary {
  events: StoryEvent[]
  locations: Location[]
  rules: SharedRule[]
  /** Each villain's tags. Events sharing one with the quest's villain come up more often. */
  villainTags: Record<string, string[]>
  /** The minion families each villain's quests use, like ["skeletons", "golems", "drakes"]. Villains not listed use DEFAULT_FAMILIES. */
  villainFamilies: Record<string, string[]>
  villains: string[]
  /** Town names for the {place} blank. */
  places: string[]
}

/**
 * One event placed in one location for a quest stop: the blanks are filled
 * with the location's words, and the shared choices that fit are added.
 * It's plain data, so it saves with the quest.
 */
export interface ComposedEvent {
  /** The id of the event it was made from. */
  piece: string
  /** Its twin group (or its own id), so the quest doesn't meet the same scene twice. */
  group: string
  /** The location's id, like "forest". */
  location: string
  title: string
  text: string
  /** The event's picture name. Missing on events saved before pictures were added, so screens skip it then. */
  image?: string
  /** The location's tags, the event's tags and its kind, all together. */
  sceneTags: string[]
  choices: StoryChoice[]
  /** What the party notices, shown before the choices, and the line after the outcome ("" for none). */
  setup: string
  aftermath: string
}
