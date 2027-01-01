/**
 * A fight on an expedition (n): a choice's { "battle": ... } effect writes the fight down
 * (see story/consequences/expeditionConsequences.ts), and it begins when the player presses
 * "Continue" (withExpeditionBattle). It's a set fight like a unique hero's (see
 * uniqueHeroes/quests/setBattle.ts): the enemies are the ones written down, in that order, as tough
 * as the trip's risk (its challenge rating), on a map rolled with the trip's dice.
 *
 * What earlier events said about the next fight is used here too, then cleared: the party's buffs,
 * how the fight starts, and every enemy's HP and attack. (Extra or fewer enemies are for a villain's
 * battle, so a set fight leaves them be; a guess.)
 *
 * Winning raises the haul by the fight's bonus, and the trip goes on (expeditionBattleEnd).
 * Losing fails the trip: no haul, but the unused supplies come home (see expeditionHome.ts).
 */
import { addLog, startingBattle, type Battle } from '../../battle/battleState'
import { withPercents } from '../../battle/enemies/enemyUnits'
import { startsWithAmbush } from '../../battle/setup/fightStart'
import { partyUnitsOn } from '../../battle/setup/setup'
import { minionsOnTiles, PARTY_TILES } from '../../battle/setup/startingTiles'
import { generateTerrain } from '../../battle/setup/terrain'
import { runEnemyPhase } from '../../battle/turns/enemyPhase'
import type { BattleUnit } from '../../battle/units'
import type { GameState } from '../../core/gameState'
import { SeededDice } from '../../core/random'
import { findAdventurer, type Adventurer } from '../../heroes/adventurers'
import type { SetEnemy } from '../../uniqueHeroes/quests/questTypes'
import type { ActiveQuest } from '../activeQuest'
import { haulLine } from '../story/consequences/expeditionConsequences'
import { emptyNextFight, type NextFight } from '../story/context'
import type { ExpeditionFight, ExpeditionRun } from './expeditionTypes'

/** The trip at the fight a choice wrote down: the battle (with the trip's dice, whose moved-on seed is saved). */
export const withExpeditionBattle = (quest: ActiveQuest, state: GameState): ActiveQuest => {
  const dice = new SeededDice(quest.seed)
  const battle = createExpeditionBattle(quest, quest.expedition!.fight!, state, dice)
  return { ...quest, battle, nextFight: emptyNextFight(), outcome: null, seed: dice.seed }
}

/**
 * A new fight, ready for its first turn: the map (rolled first), the party on its usual spots (your own
 * character, if they came along, must survive), the enemies, and after an ambush the enemies' first turn already played.
 */
const createExpeditionBattle = (quest: ActiveQuest, fight: ExpeditionFight, state: GameState, dice: SeededDice): Battle => {
  const map = generateTerrain(dice)
  const setup = { party: partyOf(quest.party, state.adventurers), mustSurvive: yourCharacterIfAlong(quest, state), hp: quest.hp, statBonus: quest.statBonus, nextFight: quest.nextFight }
  const units = [...partyUnitsOn(setup, PARTY_TILES), ...enemyUnits(fight.enemies, quest.challengeRating, quest.nextFight)]
  const battle = startingBattle({ map, units, start: [...fight.start, ...quest.nextFight.start], supplies: quest.supplies })
  return startsWithAmbush(battle) ? runEnemyPhase(addLog(battle, 'Ambush! The enemies move first.'), dice) : addLog(battle, 'Turn 1.')
}

/** Your own character's id when they're on this trip (they must survive its fights), or null when they stayed home. */
const yourCharacterIfAlong = (quest: ActiveQuest, state: GameState): string | null => {
  const you = state.playerHeroId
  return you !== null && quest.party.includes(you) ? you : null
}

/** The fight's enemies on the enemy side's starting tiles, each as written, then changed by what events said about every enemy. */
const enemyUnits = (enemies: readonly SetEnemy[], challengeRating: number, nextFight: NextFight): BattleUnit[] => {
  const units = minionsOnTiles(
    enemies.map((enemy) => enemy.kind),
    challengeRating,
  )
  return units.map((unit, index) => asWritten(unit, enemies[index], nextFight))
}

/** One enemy as written (its own percents and name), with the events' percents for every enemy added on. */
const asWritten = (unit: BattleUnit, enemy: SetEnemy, nextFight: NextFight): BattleUnit => {
  const hpPercent = (enemy.hpPercent ?? 0) + nextFight.enemyHp
  const attackPercent = (enemy.attackPercent ?? 0) + nextFight.enemyAttack
  const scaled = hpPercent || attackPercent ? withPercents(unit, hpPercent, attackPercent) : unit
  return enemy.name ? { ...scaled, name: enemy.name } : scaled
}

/** The party's adventurers from the roster, in party order, skipping any id that isn't there. */
const partyOf = (party: readonly string[], roster: readonly Adventurer[]): Adventurer[] => {
  return party.map((id) => findAdventurer(roster, id)).filter((a): a is Adventurer => a !== undefined)
}

/**
 * The trip after its fight: the fight is over (so it's gone), and a win raises the haul by its bonus.
 * Gives back the trip's run and the lines to add after the battle's own ("The haul grows by 25%.").
 */
export const expeditionBattleEnd = (expedition: ExpeditionRun, battle: Battle): { expedition: ExpeditionRun; lines: string[] } => {
  const bonus = expedition.fight?.bonusPercent ?? 0
  if (battle.result !== 'won') return { expedition: { ...expedition, fight: null }, lines: [] }
  return { expedition: { ...expedition, fight: null, haulPercent: expedition.haulPercent + bonus }, lines: [haulLine(bonus)] }
}

/** Who the fight is against, for the lines after it ("You beat the wraiths!"). */
export const foeOf = (expedition: ExpeditionRun): string => {
  return expedition.fight?.foe ?? 'the enemies'
}
