/**
 * What a choice in a unique hero's quest changes besides where the story goes (see ChoiceEffects
 * in questTypes.ts): the party's HP and the reward. Each change also gives a line saying so,
 * which shows at the top of the next scene with the choice's own `result` lines.
 */
import { formatMoney } from '../../economy/money'
import { findAdventurer, type Adventurer } from '../../heroes/adventurers'
import { heroMaxHp } from '../../gear/gear'
import type { ActiveQuest } from '../../quests/activeQuest'
import type { ChoiceEffects, SceneChoice } from './questTypes'

/** The quest after the choice's effects, and the lines that tell the player what happened. */
export const applyChoice = (quest: ActiveQuest, choice: SceneChoice, roster: readonly Adventurer[]): { quest: ActiveQuest; notes: string[] } => {
  const effects: ChoiceEffects = choice.effects ?? {}
  const hp = effects.hp ? hpChanged(quest, effects.hp, roster) : quest.hp
  const copper = Math.max(0, quest.reward.copper + (effects.rewardCopper ?? 0))
  const notes = [...(choice.result ?? []), ...effectLines(effects)]
  return { quest: { ...quest, hp, reward: { ...quest.reward, copper } }, notes }
}

/** Each party member still standing with `change` HP more (or less), kept from 1 up to their most HP. Anyone fallen stays at 0. */
const hpChanged = (quest: ActiveQuest, change: number, roster: readonly Adventurer[]): Record<string, number> => {
  const hp = { ...quest.hp }
  for (const id of quest.party) {
    const adventurer = findAdventurer(roster, id)
    const now = hp[id] ?? 0
    if (adventurer && now > 0) hp[id] = Math.min(heroMaxHp(adventurer), Math.max(1, now + change))
  }
  return hp
}

/** "Everyone loses 3 HP.", "Everyone gets 2 HP back.", "The reward grows by 50 copper." and so on, for each change. (Also read by the Info tab's dialogue preview.) */
export const effectLines = (effects: ChoiceEffects): string[] => {
  const lines: string[] = []
  if (effects.hp && effects.hp < 0) lines.push(`Everyone loses ${-effects.hp} HP.`)
  if (effects.hp && effects.hp > 0) lines.push(`Everyone gets ${effects.hp} HP back.`)
  if (effects.rewardCopper && effects.rewardCopper > 0) lines.push(`The reward grows by ${formatMoney(effects.rewardCopper)}.`)
  if (effects.rewardCopper && effects.rewardCopper < 0) lines.push(`The reward drops by ${formatMoney(-effects.rewardCopper)}.`)
  return lines
}
