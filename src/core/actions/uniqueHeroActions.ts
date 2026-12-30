/**
 * Actions on unique heroes' quests (see src/uniqueHeroes/): starting one from the Quest
 * board, and going on from scene to scene. Its battles use the usual battle actions
 * (naming the quest's id), and "Continue" after a battle is the usual continueQuest.
 */

/** Start a unique hero's next quest (like "noelani-1") with the adventurers picked (your own character and the hero go too). */
export interface StartUniqueQuestAction {
  type: 'startUniqueQuest'
  /** The quest's id, like "noelani-1". */
  quest: string
  /** The adventurers picked to go, by id, at most MAX_PARTY (see config/quests.ts). */
  party: string[]
  player: string
}

/**
 * Go on from the scene the unique hero's quest is at: the dialogue has been read (or the event card),
 * so on to the next scene. At a scene that ends with choices, `choice` says which, counting from 0.
 */
export interface AdvanceUniqueQuestAction {
  type: 'advanceUniqueQuest'
  /** The quest under way's id, like "noelani-1". */
  quest: string
  choice?: number
  player: string
}
