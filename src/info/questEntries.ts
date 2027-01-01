/**
 * Encyclopedia entries for the Quest board: the usual quests and the towns they unlock, bandit
 * camp quests, aid quests, and giving up a battle. Every number comes from the quest board's
 * JSON (src/quests/kinds/data/) and src/config/quests.ts, so the Info tab changes with them.
 */
import { LOOT_CHANCE, MAX_PARTY } from '../config/quests'
import { VILLAGES_OPEN_AT_START } from '../config/map'
import { formatMoney } from '../economy/money'
import { AID_QUEST_KIND, BOSS_QUEST_KIND, CAMP_QUEST_KIND } from '../quests/kinds/questKinds'
import type { InfoEntry } from './infoEntry'

/** The line under the section's heading. */
export const QUESTS_INTRO =
  'Quests are picked on the Quests tab. The party takes all the kingdom’s supplies along (arrows, gunpowder, crystals, reverence...), and whatever isn’t used comes back.'

/** The five entries, in the order a new player meets them. */
export const questEntries = (): InfoEntry[] => {
  return [usualQuestEntry(), townsEntry(), campEntry(), aidEntry(), giveUpEntry()]
}

/** A share as a whole percent, like "50%" for 0.5. */
const percent = (share: number): string => {
  return `${Math.round(share * 100)}%`
}

/** The usual quests: stops, a villain at the end, the party and the reward. */
const usualQuestEntry = (): InfoEntry => {
  const { boardSize, stops, rewardPerStop } = BOSS_QUEST_KIND
  return {
    id: 'quest-usual',
    name: 'Usual quests',
    facts: [
      `The board shows ${boardSize} at a time (more while more towns are locked). Each has ${stops.min} to ${stops.max} stops: quest events, then a battle with its villain at the last`,
      `Up to ${MAX_PARTY} heroes you pick go, and your own character always goes on top of them. If your character falls, or everyone does, the quest fails and pays nothing`,
      `Each stop is worth ${formatMoney(rewardPerStop.copper)} and ${rewardPerStop.experience} experience for each hero, and there’s a ${percent(LOOT_CHANCE)} chance one armory item comes home too`,
    ],
  }
}

/** Locked towns: each has a quest naming it. */
const townsEntry = (): InfoEntry => {
  const open = VILLAGES_OPEN_AT_START === 1 ? 'only the village nearest the castle is open' : `only the ${VILLAGES_OPEN_AT_START} villages nearest the castle are open`
  return {
    id: 'quest-towns',
    name: 'Unlocking towns',
    facts: [
      `In a new game ${open}. Every other village and the port town is locked: it can’t be built in, sends no convoys and isn’t raided`,
      'Each locked town has a usual quest on the board that names it (“Win to unlock ...”). Win it, in any order, and that town opens. Other quests unlock nothing',
    ],
  }
}

/** Bandit camp quests. */
const campEntry = (): InfoEntry => {
  return {
    id: 'quest-camp',
    name: 'Bandit camps',
    facts: [
      'While bandits camp on a village’s road, its convoys are robbed far more often, and a quest to clear the camp comes up on the board',
      `It plays like a usual quest but pays ${CAMP_QUEST_KIND.rewardBonus} times the reward, and coming home clears the camp`,
    ],
  }
}

/** Aid quests: carry food and medicine. */
const aidEntry = (): InfoEntry => {
  const { everyHours, cargo, reward } = AID_QUEST_KIND
  return {
    id: 'quest-aid',
    name: 'Aid quests',
    facts: [
      `One at a time, a new one every ${everyHours} hours: take food and medicine (${cargo.min} to ${cargo.max} of each) from the kingdom’s store to a kingdom in need. No villain at the end`,
      'By road (convoy battles to defend your carts), by sea (pirate fights, with your port’s ships) or both; the sea routes only once the port town is open',
      `Pays ${formatMoney(reward.copper)}, plus ${formatMoney(reward.copperPerStep)} for every ${cargo.step} more food and medicine together, and the more cargo, the tougher the enemies. A failed aid quest loses the cargo and pays nothing`,
    ],
  }
}

/** Giving up a battle. */
const giveUpEntry = (): InfoEntry => {
  return {
    id: 'quest-give-up',
    name: 'Giving up',
    facts: ['Every battle has a Give up button on your own turn. It loses the battle just as if your side had been beaten, and costs nothing more than that'],
  }
}
