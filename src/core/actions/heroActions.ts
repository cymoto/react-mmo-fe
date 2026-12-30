/**
 * Actions on the adventurers: hiring and letting go at the inn, and the
 * temple, barracks and spell schools (attribute points, deities, respecs,
 * spells).
 */

// --- The inn ---

/** Hire one of the inn's recruits, if there's a free roster slot and the player can afford them. */
export interface HireRecruitAction {
  type: 'hireRecruit'
  /** The recruit's id, like "a4". */
  recruit: string
  player: string
}

/** Let an adventurer go, freeing their roster slot. */
export interface DismissAdventurerAction {
  type: 'dismissAdventurer'
  /** The adventurer's id, like "a4". */
  adventurer: string
  player: string
}

// --- Your own character ---

/**
 * Make your own character when a new game starts: a name, a look and how the stats are spread.
 * It only works once (see heroes/playerCharacter.ts). Every field comes in as plain data,
 * so the rules check each one before trusting it.
 */
export interface CreateCharacterAction {
  type: 'createCharacter'
  name: string
  /** The look picked in the character maker: gender, skin, hair style and hair color (see heroes/heroLook.ts). */
  look: unknown
  /** The six stats after spending the points, like { strength: 4, intelligence: 2, ... }. */
  stats: Record<string, unknown>
  player: string
}

// --- The temple, barracks and spell schools ---

/** Pay the temple for one more attribute point for an adventurer. */
export interface BuyAttributePointAction {
  type: 'buyAttributePoint'
  adventurer: string
  player: string
}

/** Spend one attribute point to raise one of an adventurer's stats by 1. */
export interface SpendAttributePointAction {
  type: 'spendAttributePoint'
  adventurer: string
  /** The stat to raise, like "wisdom". */
  stat: string
  player: string
}

/** Pick (or switch) an adventurer's deity. Switching drops Faith to 0. */
export interface ChooseDeityAction {
  type: 'chooseDeity'
  adventurer: string
  /** The deity's id from deities.ts, like "sun". */
  deity: string
  player: string
}

/** Pay to put an adventurer's stats back to how they started, and get the added points back. */
export interface RespecAction {
  type: 'respec'
  adventurer: string
  player: string
}

/**
 * Unlock a spell (at the Magic Academy, with magic crystals) or a miracle (at the Temple,
 * with reverence) for the whole kingdom, so heroes can be taught it (see spellTrees/spellTrees.ts).
 */
export interface UnlockSpellAction {
  type: 'unlockSpell'
  /** The spell's id from battle/spells.ts, like "fireball". */
  spell: string
  player: string
}

/** Pay the temple to teach an adventurer a spell or miracle. */
export interface LearnSpellAction {
  type: 'learnSpell'
  adventurer: string
  /** The spell's id from battle/spells.ts, like "heal". */
  spell: string
  player: string
}
