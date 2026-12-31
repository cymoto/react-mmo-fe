/**
 * Penelope's spiked club heals her (n): "heals 10% of the damage she deals with her spiked club".
 *
 * Every smash that lands heals her the club's `healShare` (n: 10%) of the damage that landed: what
 * was left after the enemy's defense and any Barrier, the same number the log shows. It's rounded
 * down, but a hit always heals at least 1 (even one a Barrier took all of). A miss (a dodge) heals
 * nothing, because a missed hit never gets here. She never heals past her most HP.
 *
 * strike.ts calls clubHeal for every hit that lands, whoever made it; it does nothing for a unit
 * without a club. Pure: no React, no timers.
 */
import type { SpikedClub } from '../../config/uniqueHeroes'
import { addLog, findUnit, replaceUnit, type Battle } from '../../battle/battleState'
import { withHealing } from '../../battle/hitPoints'
import { clubOf } from './uniqueHeroUnit'

/** The fewest HP a hit that landed heals (n: "at least 1 on a hit"). */
const LEAST_HEAL = 1

/** How much a club hit that landed for `damage` heals: its share of the damage, rounded down, at least 1. */
export const clubHealFor = (club: SpikedClub, damage: number): number => {
  return Math.max(LEAST_HEAL, Math.floor(damage * club.healShare))
}

/**
 * The battle after the attacker's club hit landed for `damage`: she heals her share, up to her
 * most HP, with a log line. The battle as it was for an attacker with no club, or one already at full HP.
 */
export const clubHeal = (battle: Battle, attackerId: string, damage: number): Battle => {
  // The attacker as she is now in the battle (the hit may have changed something on her).
  const attacker = findUnit(battle, attackerId)
  const club = attacker && clubOf(attacker)
  if (!attacker || !club || attacker.hp <= 0) return battle
  const healed = withHealing(attacker, clubHealFor(club, damage))
  if (healed.hp === attacker.hp) return battle
  return addLog(replaceUnit(battle, healed), `${attacker.name} heals ${healed.hp - attacker.hp} HP from the smash.`)
}
