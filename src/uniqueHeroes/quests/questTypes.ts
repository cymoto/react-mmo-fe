/**
 * The shapes a unique hero's quest is written in (see README.md beside this file for how to write one).
 *
 * A unique hero's quest isn't rolled from random events like the usual quests: it's a set story,
 * written out as plain data. It's a list of scenes, each with an id. The quest starts at its
 * `start` scene and goes from scene to scene until one leads nowhere (`next: null`), which
 * means the quest is won. There are three kinds of scene:
 *
 * - 'dialogue': JRPG-style talk. Each line is one speaker's portrait on the left or the right
 *   with a text box under it; the player clicks (or presses Enter or Space) through them.
 * - 'event': a story card like the usual quests' events: a title, a few paragraphs, maybe a picture.
 * - 'battle': a set battle on the grid against the enemies listed. Win it and the quest goes on
 *   to `next`; lose it and the quest fails (it can be tried again from the Quest board).
 *
 * A dialogue or event scene either goes straight on to `next`, or ends with `choices`: each choice
 * leads to its own scene (that's how the story branches), and can change the party's HP or the reward.
 *
 * Every quest is written as a JSON file in data/ (see README.md beside this file), checked against
 * data/quest.schema.json when it's read (questFiles.ts). These types and that schema describe the
 * same shapes (tests/questFiles.test.ts keeps them in step), so a field added here goes there too.
 */
import type { UniqueHeroId } from '../../config/uniqueHeroes'
import type { StatName } from '../../heroes/stats'
import type { QuestReward } from '../../quests/questBoard'

/** A scene's id, like "intro" or "camp-fight". Unique within its quest. */
export type SceneId = string

/** Which side of the dialogue box a speaker's portrait stands on. */
export type PortraitSide = 'left' | 'right'

/**
 * Who says a line. These can always speak:
 * - 'narrator': no name and no portrait, just the words,
 * - 'you': your own character, with their name and round portrait,
 * - any unique hero, by their id in src/config/uniqueHeroes.ts, like 'noelani' (their name and portrait come from there).
 * Anyone else is a key in the quest's `cast`, like 'jack'.
 */
export type SpeakerId = string

/** One line of dialogue. `{you}` in the text is filled with your own character's name. */
export interface DialogueLine {
  speaker: SpeakerId
  /** Where their portrait stands. Left out: the left. (The narrator has no portrait.) */
  side?: PortraitSide
  text: string
}

/**
 * Someone in the quest's cast: either a unique hero (their name and portrait come from
 * src/config/uniqueHeroes.ts and public/art/portraits/<id>.png), or anyone else, by name,
 * with a portrait picture under public/ or none (then only their name shows).
 */
export type CastMember = { uniqueHero: UniqueHeroId } | { name: string; portrait: string | null }

/** What a choice changes, besides where the story goes. Every part is optional. */
export interface ChoiceEffects {
  /**
   * HP added to every party member still standing (below 0 takes HP away). Nobody goes
   * below 1 HP or above their most HP from a choice: only battles can make someone fall.
   */
  hp?: number
  /** Copper added to the quest's reward (paid when it's won). */
  rewardCopper?: number
}

/** Where a checked choice goes when its check fails, what that changes, and the lines that say so. */
export interface CheckFail {
  /** The scene it leads to instead, or null to win the quest right there. */
  next: SceneId | null
  effects?: ChoiceEffects
  /** Lines that tell what happened, shown at the top of the next scene. */
  result?: string[]
}

/**
 * A stat check on a choice, like an Agility check to sneak in (see choiceChecks.ts): the party's
 * best at that stat rolls against the need with the quest's dice. Passing goes on as the choice
 * says (its own next, effects and result); failing goes the `fail` way instead.
 */
export interface ChoiceCheck {
  /** The stat that's checked, like 'agility'. */
  stat: StatName
  /** The stat it needs for the usual chance (60% at the need, 10% more or less for each point over or under). */
  need: number
  fail: CheckFail
}

/** One choice at the end of a dialogue or event scene. */
export interface SceneChoice {
  /** The button's words, like "Sneak in through the canyon". */
  label: string
  /** The scene it leads to, or null to win the quest right there. With a check: where it leads when the check passes. */
  next: SceneId | null
  effects?: ChoiceEffects
  /** Lines that tell what happened, shown at the top of the next scene. */
  result?: string[]
  /** A stat check that decides which way it goes. Left out: it always goes to `next`. */
  check?: ChoiceCheck
}

/** What every scene may have: a note for writers. */
interface SceneNote {
  /** Notes for writers, like which numbers are guesses. Never shown in the game. */
  note?: string
}

/** The parts every talking scene has: either `choices`, or `next` (null or left out wins the quest). */
interface SceneFlow extends SceneNote {
  /** The choices at the end. With choices, `next` isn't used. */
  choices?: SceneChoice[]
  /** Where the story goes after this scene when there are no choices. Null or left out: the quest is won. */
  next?: SceneId | null
}

/** JRPG-style talk: portraits and a text box, clicked through line by line. */
export interface DialogueScene extends SceneFlow {
  kind: 'dialogue'
  lines: DialogueLine[]
}

/** A story card, like a usual quest's event. */
export interface EventScene extends SceneFlow {
  kind: 'event'
  title: string
  /** The paragraphs of the story. */
  text: string[]
  /** An event picture's name from public/art/events/ (like "forest"), or left out for none. */
  image?: string
}

/** One enemy in a set battle. */
export interface SetEnemy {
  /** An enemy kind from src/config/enemies.ts, like 'bandit' or 'bandit_musketeer'. */
  kind: string
  /** A name of its own, like "Sable Jack" (left out: the kind's usual name). */
  name?: string
  /** Makes it tougher or weaker: its HP (and attack) go up or down by this percent, like 50 or -20. */
  hpPercent?: number
  attackPercent?: number
}

/** A set battle on the grid. The map is the same every time the quest is played (it's rolled from the quest's own seed). */
export interface BattleScene extends SceneNote {
  kind: 'battle'
  /** Who you fight, for the battle's title and the lines after it, like "the Rattlesnake Gang". */
  foe: string
  /** The enemies, in the order they stand (see minionsOnTiles in battle/setup/startingTiles.ts). */
  enemies: SetEnemy[]
  /** How tough they are (see battle/challengeRating.ts). Left out: the quest's challenge rating. */
  challengeRating?: number
  /** True if the enemies move first. */
  ambush?: boolean
  /** Where the story goes after a win, or null to win the quest. */
  next: SceneId | null
}

export type Scene = DialogueScene | EventScene | BattleScene

/**
 * One quest of a unique hero's chain, as written in its own JSON file in data/ (see README.md).
 * The file's name is the quest's id, so the file holds everything but the id.
 */
export interface UniqueQuestData {
  /** Notes for writers: what the story is about, which numbers are guesses. Never shown in the game. */
  note?: string
  /** The unique hero whose quest it is. They go along, and you control them in its battles. */
  heroId: UniqueHeroId
  /**
   * Where it comes in the hero's chain: 1 for their first quest, 2 for the next, and so on.
   * The hero offers them one at a time in this order, and joins you after the last one.
   */
  step: number
  /** Its name on the board and at the top of the quest, like "the blue-haired gunslinger". */
  name: string
  /** A line or two for the board, saying what it's about. */
  blurb: string
  /** A town or place, for the board. */
  place: string
  /** Copper and experience for winning it (experience for each party member, the unique hero too). */
  reward: QuestReward
  /** How tough its battles' enemies are, unless a battle says otherwise (see battle/challengeRating.ts). */
  challengeRating: number
  /** The quest's own dice seed: the same seed gives the same battle maps every time it's played. */
  seed: number
  /** Everyone else who talks (besides the narrator, you and the unique heroes), by the key their lines use. Left out: nobody else. */
  cast?: Record<SpeakerId, CastMember>
  /** The first scene. */
  start: SceneId
  scenes: Record<SceneId, Scene>
}

/** A quest with its id (its file's name, like "noelani-1"), the way the rules and screens use it. */
export interface UniqueQuest extends UniqueQuestData {
  id: string
}

/** A unique hero's quest under way (ActiveQuest.unique). Plain data, so it saves with the game. */
export interface UniqueQuestRun {
  heroId: UniqueHeroId
  /** The quest's id, like "noelani-1". */
  questId: string
  /** The scene the party is at now. */
  scene: SceneId
  /** What the last choice did, shown at the top of this scene ("Everyone loses 2 HP."), or none. */
  notes: string[]
}

