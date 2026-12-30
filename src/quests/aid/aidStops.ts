/**
 * Setting up an aid quest's next stop, by its route's plan (AID_STOP_PLANS in config/aidQuests.ts):
 *
 * - 'event': a story event, picked as on any quest but with no boss or villain in it (see eventStop.ts).
 * - 'convoy': a convoy battle on the road: the heroes guard the carts (see battle/garrison/aidConvoyBattle.ts).
 * - 'sea': a fight with pirates at sea: the ships sailing with the cargo against a pirate fleet
 *   as strong as the quest's pirate rating (see naval/fleets/fleetBattles.ts). The ships' captains fight
 *   on deck if a ship is boarded; the party stays aboard and out of it.
 *
 * Every roll uses the quest's own dice, and the moved-on seed is saved.
 */
import { createAidConvoyBattle } from '../../battle/garrison/aidConvoyBattle'
import type { GameState } from '../../core/gameState'
import { SeededDice } from '../../core/random'
import { findAdventurer, type Adventurer } from '../../heroes/adventurers'
import { createSeaFightBattle } from '../../naval/fleets/fleetBattles'
import { pirateFleetFor } from '../../naval/fleets/pirateFleets'
import { withCaptainUnits } from '../../port/captains'
import type { ActiveQuest } from '../activeQuest'
import { setUpEventStop } from '../eventStop'
import { emptyNextFight } from '../story/context'
import type { StoryLibrary } from '../story/types'
import type { AidRun } from './aidQuest'

/** The aid quest at its next stop (quest.stopsDone counts the stops behind it), set up by the plan. */
export const setUpAidStop = (quest: ActiveQuest, state: GameState, library: StoryLibrary): ActiveQuest => {
  const aid = quest.aid!
  const kind = aid.plan[quest.stopsDone] ?? 'event'
  if (kind === 'convoy') return withConvoyBattle(quest, state.adventurers, state.playerHeroId)
  if (kind === 'sea') return withSeaBattle(quest, aid, state)
  return setUpEventStop(quest, state, library)
}

/** True when the aid quest's stop number `stopIndex` (from 0) is a battle: a convoy battle or a sea fight. */
export const isAidBattleStop = (aid: AidRun, stopIndex: number): boolean => {
  return aid.plan[stopIndex] === 'convoy' || aid.plan[stopIndex] === 'sea'
}

/**
 * The quest at a convoy battle, with the quest's dice. What events said about the next battle
 * (stat buffs for this fight) is used, then cleared, as at a usual quest's battle.
 */
const withConvoyBattle = (quest: ActiveQuest, roster: readonly Adventurer[], playerHeroId: string | null): ActiveQuest => {
  const dice = new SeededDice(quest.seed)
  const battle = createAidConvoyBattle({
    party: quest.party.map((id) => findAdventurer(roster, id)).filter((a): a is Adventurer => a !== undefined),
    mustSurvive: playerHeroId,
    hp: quest.hp,
    statBonus: quest.statBonus,
    nextFight: quest.nextFight,
    strength: quest.aid!.convoyStrength,
    challengeRating: quest.challengeRating,
    supplies: quest.supplies,
    dice,
  })
  return { ...quest, battle, nextFight: emptyNextFight(), seed: dice.seed }
}

/** The quest at a sea fight: the pirates (rolled first) and the battle's own seed, both with the quest's dice. */
const withSeaBattle = (quest: ActiveQuest, aid: AidRun, state: GameState): ActiveQuest => {
  const dice = new SeededDice(quest.seed)
  const pirates = pirateFleetFor(aid.pirateRating, dice)
  const seaSeed = Math.floor(dice.next() * 4_294_967_296)
  const seaBattle = createSeaFightBattle(withCaptainUnits(state, aid.ships), pirates, seaSeed)
  return { ...quest, aid: { ...aid, seaBattle }, seed: dice.seed }
}
