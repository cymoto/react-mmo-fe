/**
 * The "Next battle" summary on the quest screen: short lines listing what the
 * quest's choices so far have changed about the battle ahead, like
 * "+2 Bone hound", "Enemies +20% HP" or "Mira +1 STR".
 *
 * It only reads the notes (see NextFight in context.ts), so showing it changes nothing.
 */
import { ENEMIES } from '../../../config/enemies'
import { findAdventurer, type Adventurer } from '../../../heroes/adventurers'
import { STAT_INFO, STAT_NAMES, type Stats } from '../../../heroes/stats'
import type { NextFight } from '../context'
import { signed } from './effectType'

/** Every pending change to the next battle, one short line each. Empty when there are none. */
export const nextFightSummary = (nextFight: NextFight, roster: readonly Adventurer[]): string[] => {
  return [
    ...startLines(nextFight.start),
    ...extraEnemyLines(nextFight.enemies),
    ...fewerEnemyLines(nextFight.enemies),
    ...percentLine('Enemies', nextFight.enemyHp, 'HP'),
    ...percentLine('Enemies', nextFight.enemyAttack, 'attack'),
    ...percentLine('Boss', nextFight.bossPercent, 'HP'),
    ...buffLines(nextFight.buffs, roster),
  ]
}

/** How the fight starts. An ambush and a head start cancel out (see battle/enemyPhase.ts). */
const startLines = (start: readonly string[]): string[] => {
  const ambush = start.includes('ambush')
  const headstart = start.includes('headstart')
  const lines: string[] = []
  if (ambush && headstart) lines.push('Ambush and head start cancel out')
  else if (ambush) lines.push('Ambush: the enemies move first')
  else if (headstart) lines.push('Head start: you move first')
  if (start.includes('shield')) lines.push('Shielded on the first enemy turn')
  if (start.includes('slow')) lines.push('Enemies slowed on their first turn')
  return lines
}

/** "+2 Bone hound" for each kind with extra enemies. */
const extraEnemyLines = (enemies: Record<string, number>): string[] => {
  return Object.entries(enemies)
    .filter(([, count]) => count > 0)
    .map(([kind, count]) => `+${count} ${ENEMIES[kind]?.name ?? kind}`)
}

/** One line for all the fewer enemies together, because a remove can take any minion (see battle/setup.ts). */
const fewerEnemyLines = (enemies: Record<string, number>): string[] => {
  const fewer = Object.values(enemies).reduce((total, count) => total + Math.max(0, -count), 0)
  if (fewer === 0) return []
  return [`${fewer} fewer ${fewer === 1 ? 'enemy' : 'enemies'}`]
}

/** "Enemies +20% HP", or nothing for 0. */
const percentLine = (who: string, percent: number, what: string): string[] => {
  return percent === 0 ? [] : [`${who} ${signed(percent)}% ${what}`]
}

/** "Mira +1 STR, -1 AGI" for each hero with next-battle stat changes. */
const buffLines = (buffs: Record<string, Partial<Stats>>, roster: readonly Adventurer[]): string[] => {
  return Object.entries(buffs).flatMap(([id, buff]) => {
    const changes = statChanges(buff)
    const name = findAdventurer(roster, id)?.name
    return name && changes.length > 0 ? [`${name} ${changes.join(', ')}`] : []
  })
}

/** ["+1 STR", "-1 AGI"]: each stat the buff changes (zeros left out), in the usual stat order. */
const statChanges = (buff: Partial<Stats>): string[] => {
  return STAT_NAMES.filter((stat) => buff[stat]).map((stat) => `${signed(buff[stat]!)} ${STAT_INFO[stat].short}`)
}
