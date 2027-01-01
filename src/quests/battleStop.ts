/**
 * Battle stops on a quest: the grid battle at the end of every quest.
 *
 * When the quest reaches its last stop, a battle starts against the quest's
 * villain, set up from what the quest's events said (see battle/setup.ts),
 * with enemies as tough as the quest's challenge rating.
 * Battle actions (move, attack, cast, wait, end turn) all go through
 * runBattleCommand here: it rolls with the quest's dice, saves the moved-on
 * seed, keeps each hero's items in step with their unit's, and once the battle is
 * won or lost, writes down what happened and each adventurer's HP, ready for "Continue".
 * An expedition's fights (at any stop, see expeditions/expeditionBattle.ts) go through it too.
 */
import type { Adventurer } from '../heroes/adventurers'
import { findAdventurer } from '../heroes/adventurers'
import type { Battle } from '../battle/battleState'
import { createBattle } from '../battle/setup/setup'
import type { GameState } from '../core/gameState'
import type { ActiveQuest, QuestBetweenStops } from './activeQuest'
import { SeededDice } from '../core/random'
import { emptyNextFight } from './story/context'
import { withItemsFromUnits } from '../items/afterBattle'
import type { StoryLibrary } from './story/types'
import { afterConvoyBattle } from './aid/aidConvoy'
import { expeditionBattleEnd, foeOf } from './expeditions/expeditionBattle'
import { wasGivenUp } from '../battle/turns/giveUp'

/** The last stop of a quest is its battle. `stopIndex` counts from 0. */
export const isBattleStop = (stopIndex: number, stops: number): boolean => {
  return stopIndex === stops - 1
}

/**
 * Sets up the quest's battle with the quest's dice. The notes events left
 * for the fight are used up, so a later battle wouldn't get them again.
 * `playerHeroId` is your own character (or null): the battle is lost if they fall.
 */
export const withBattle = <Q extends QuestBetweenStops>(quest: Q, roster: readonly Adventurer[], library: StoryLibrary, playerHeroId: string | null = null): Q => {
  const dice = new SeededDice(quest.seed)
  const battle = createBattle({
    party: partyAdventurers(quest.party, roster),
    mustSurvive: playerHeroId,
    hp: quest.hp,
    statBonus: quest.statBonus,
    villain: quest.villain,
    villainTags: library.villainTags,
    nextFight: quest.nextFight,
    dice,
    supplies: quest.supplies,
    challengeRating: quest.challengeRating,
  })
  return { ...quest, battle, nextFight: emptyNextFight(), seed: dice.seed }
}

/** The party's adventurers from the roster, in party order, skipping any id that isn't hired. */
const partyAdventurers = (party: readonly string[], roster: readonly Adventurer[]): Adventurer[] => {
  // The filter's "a is Adventurer" tells TypeScript that the undefineds are gone.
  return party.map((id) => findAdventurer(roster, id)).filter((a): a is Adventurer => a !== undefined)
}

/**
 * Runs one battle command on the quest under way. Nothing changes if the
 * quest isn't this one, there's no battle on, or the battle is already over.
 */
export const runBattleCommand = (
  state: GameState,
  questId: string,
  command: (battle: Battle, dice: SeededDice) => Battle,
): GameState => {
  const quest = state.activeQuest
  if (!quest || quest.id !== questId || !quest.battle || quest.outcome !== null) return state

  const dice = new SeededDice(quest.seed)
  const battle = command(quest.battle, dice)
  // A command that changed nothing (like a move to a tile out of reach) gives back the very same battle.
  if (battle === quest.battle) return state

  const updated: ActiveQuest = { ...quest, battle, seed: dice.seed }
  // A potion used is gone from the hero's own bag at once (see items/afterBattle.ts).
  const withBags = withItemsFromUnits(state, battle.units)
  return { ...withBags, activeQuest: battle.result === 'fighting' ? updated : finishBattle(updated) }
}

/** The battle is over: copy each adventurer's HP back to the quest, and say how it went. */
const finishBattle = (quest: ActiveQuest): ActiveQuest => {
  const battle = quest.battle!
  // What the party didn't use in the battle stays with the quest, to come home with them.
  const after = { ...quest, hp: hpAfterBattle(quest.hp, battle), supplies: battle.supplies }
  if (quest.expedition) return finishExpeditionFight(after, battle)
  return quest.aid ? finishConvoyBattle(after, battle) : { ...after, outcome: battleOutcome(battle, quest.villain) }
}

/** An expedition's fight is over: the lines say how it went against its foe, and a win raises the haul (see expeditions/expeditionBattle.ts). */
const finishExpeditionFight = (quest: ActiveQuest, battle: Battle): ActiveQuest => {
  const end = expeditionBattleEnd(quest.expedition!, battle)
  return { ...quest, expedition: end.expedition, outcome: [...battleOutcome(battle, foeOf(quest.expedition!)), ...end.lines] }
}

/**
 * An aid quest's convoy battle is over: what the carts still carry (see aid/aidConvoy.ts), and the lines
 * that say how it went: your own character's fall first (if that lost it), then the convoy, then who fell.
 */
const finishConvoyBattle = (quest: ActiveQuest, battle: Battle): ActiveQuest => {
  const convoy = afterConvoyBattle(quest.aid!, battle)
  const fallenLeader = battle.units.find((unit) => unit.mustSurvive && unit.hp <= 0)
  const leaderLine = battle.result === 'lost' && fallenLeader ? [questFailedLine(fallenLeader.name)] : []
  return { ...quest, aid: convoy.aid, outcome: [...leaderLine, ...convoy.outcome, ...fallenLines(battle)] }
}

/** "Mira fell in the battle." for each party member at 0 HP (carts aren't party members). */
const fallenLines = (battle: Battle): string[] => {
  return battle.units.filter((unit) => unit.side === 'party' && unit.kind === 'adventurer' && unit.hp <= 0).map((unit) => `${unit.name} fell in the battle.`)
}

/** The quest's HP list with each party unit's HP from the battle copied in. */
export const hpAfterBattle = (questHp: Record<string, number>, battle: Battle): Record<string, number> => {
  const hp = { ...questHp }
  for (const unit of battle.units) if (unit.side === 'party') hp[unit.id] = unit.hp
  return hp
}

/**
 * The lines shown after the battle: "You beat the Bone Abbot!" and who fell, or for a loss
 * "<your character> has fallen. The quest has failed." (when they fell), "You gave up against ..." (see
 * battle/turns/giveUp.ts) or "The party fell to ...".
 */
export const battleOutcome = (battle: Battle, villain: string): string[] => {
  const fallenLeader = battle.units.find((unit) => unit.mustSurvive && unit.hp <= 0)
  if (battle.result === 'lost' && fallenLeader) return [questFailedLine(fallenLeader.name)]
  if (wasGivenUp(battle)) return [`You gave up against ${villain}.`]
  if (battle.result === 'lost') return [`The party fell to ${villain}.`]
  const fallen = battle.units.filter((unit) => unit.side === 'party' && unit.hp <= 0).map((unit) => `${unit.name} fell in the battle.`)
  return [`You beat ${villain}!`, ...fallen]
}

/** The line that ends a quest when your own character falls: "Rook has fallen. The quest has failed." */
export const questFailedLine = (heroName: string): string => {
  return `${heroName} has fallen. The quest has failed.`
}
