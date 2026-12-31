/**
 * A strike: one unit's normal attack on another (a sword swing, an arrow, a
 * musket shot, an enemy's claw). Both sides use it: adventurers on your turn
 * (see playerTurn.ts) and enemies on theirs (see enemyPhase.ts).
 *
 * In order:
 * 1. Roll for a dodge, then roll the damage (see combat.ts).
 * 2. A Barrier on the target takes some off (see barrier.ts).
 * 3. Take off the HP, write it in the log, and see if the target fell.
 * 4. A special enemy's ability may add to the hit (see onHit.ts), and Penelope's spiked club
 *    heals her a share of it (see uniqueHeroes/combat/clubHeal.ts).
 * 5. Add a fight scene for the screen to play (see scenes.ts).
 * First of all, the attacker turns toward the target (see board/facing.ts). When Penelope guards the target,
 * she takes the hit instead: it's worked out against her (her dodge, defense, Barrier and Sparkleshield), any
 * side effect lands on her, and the log and fight card say so (see uniqueHeroes/combat/guardLinks.ts).
 */
import { blockDamage } from '../statusEffects/barrier'
import type { SeededDice } from '../../core/random'
import { onHit } from '../abilities/onHit'
import { addLog, afterHurt, findUnit, replaceUnit, type Battle } from '../battleState'
import { poweredAmount, resolveAttack } from './combat'
import { withChangesScene, type SceneResult } from '../scenes/scenes'
import { withDamageTaken } from '../hitPoints'
import type { BattleUnit } from '../units'
import { turnToward } from '../board/facing'
import { faeTrickSaves, slipAwayLine, slippedAway } from '../../uniqueHeroes/combat/talents/faeStatuses'
import { dustMissLine } from '../../uniqueHeroes/combat/talents/talentText'
import { clubHeal } from '../../uniqueHeroes/combat/clubHeal'
import { hitTakerOf, takesTheHitLine } from '../../uniqueHeroes/combat/guardLinks'

/** Ways to change a strike. Each one left out takes its usual value. */
export interface StrikeOptions {
  /** True while the party is shielded (a quest event's "shield" note): the damage is halved. Usually false. */
  halved?: boolean
  /** False to add no fight scene for the screen (see scenes.ts): a hit the parry card already showed, so it isn't shown twice. Usually true. */
  showScene?: boolean
  /** The damage is multiplied by this (a bullseye in the aiming game, see aimAttempt.ts, or the strike game's zone, see strikeAttempt.ts). Usually 1. */
  power?: number
  /** What the fight scene and the log call the hit: "attacks" usually, "counters" for a counter attack (see counterAttack.ts). */
  action?: 'attacks' | 'counters'
}

/**
 * One unit's normal attack on another: roll for a dodge, take off the damage,
 * write it in the log, and see if the battle is over.
 * `options` can change it (see StrikeOptions); left out, it's a plain hit with a fight scene.
 */
export const strike = (unturned: Battle, attackerId: string, targetId: string, dice: SeededDice, options: StrikeOptions = {}): Battle => {
  const { halved = false, showScene = true, power = 1, action = 'attacks' } = options
  // The attacker turns toward the one it hits (see board/facing.ts): this is how a counter attack turns round.
  const battle = turnToward(unturned, attackerId, findUnit(unturned, targetId)!.tile)
  const attacker = findUnit(battle, attackerId)!
  const meant = findUnit(battle, targetId)!
  // Penelope takes the hit for the ally she guards (see uniqueHeroes/combat/guardLinks.ts).
  const target = hitTakerOf(battle, meant)
  const guarded = target.id !== meant.id
  const rolled = rollStrike(battle, attacker, target, dice, halved, power)
  // Vairess's Fae trick turns a hit that would kill her into a dodge (see uniqueHeroes/combat/talents/faeStatuses.ts).
  const slipped = !rolled.dodged && faeTrickSaves(target, rolled.damage)
  const dodged = rolled.dodged || slipped
  const damage = dodged ? 0 : rolled.damage
  // A counter attack is named in the log first, so it reads as one.
  const countered = action === 'counters' ? addLog(battle, `${attacker.name} counters ${target.name}!`) : battle
  const noted = guarded ? addLog(countered, takesTheHitLine(target, meant)) : countered
  const after = dodged ? missed(noted, attacker, target, rolled.dusted === true, slipped) : landHit(noted, attacker, target, damage)
  if (!showScene) return after
  // The target's own result is named; anyone a boulder's splash or a chill also caught is found by comparing.
  const targetResult = strikeResult(target, damage, { dodged, slipped, guardedFor: guarded ? meant.id : null })
  return withChangesScene(battle, after, attackerId, action, [targetResult])
}

/**
 * What the fight card shows happening to the one who took the strike: a hit for `damage`, or a dodge.
 * `slipped`: the dodge was Vairess's Fae trick (the card sparkles on her). `guardedFor`: the id of the
 * ally Penelope took the hit for (the card shows her jumping in front of them), or null.
 */
const strikeResult = (taker: BattleUnit, damage: number, how: { dodged: boolean; slipped: boolean; guardedFor: string | null }): SceneResult => {
  return {
    unitId: taker.id,
    change: how.dodged ? 'dodge' : 'hit',
    amount: damage,
    ...(how.slipped ? { slippedAway: true } : {}),
    ...(how.guardedFor ? { guardedFor: how.guardedFor } : {}),
  }
}

/** Rolls the dodge and the damage, puts the shot's power on it, then lets a Barrier take some off. A dodge does 0. `dusted`: it missed in Fairydust. */
const rollStrike = (battle: Battle, attacker: BattleUnit, target: BattleUnit, dice: SeededDice, halved: boolean, power: number): { dodged: boolean; damage: number; dusted?: boolean } => {
  const { dodged, damage: rolled, dusted } = resolveAttack(attacker, target, dice, halved, battle.map)
  return { dodged, dusted, damage: dodged ? 0 : blockDamage(target, poweredAmount(rolled, power)) }
}

/** The hit didn't land: a dodge, a miss in Fairydust, or Vairess's Fae trick (which is then used up). Only logged. */
const missed = (battle: Battle, attacker: BattleUnit, target: BattleUnit, dusted: boolean, slipped: boolean): Battle => {
  if (slipped) return addLog(replaceUnit(battle, slippedAway(target)), slipAwayLine(target))
  if (dusted) return addLog(battle, dustMissLine(attacker, target))
  return addLog(battle, `${target.name} dodges ${attacker.name}.`)
}

/** The hit lands: take off the damage, log it, see who fell, then any ability the attacker has adds to it. */
const landHit = (battle: Battle, attacker: BattleUnit, target: BattleUnit, damage: number): Battle => {
  const hurt = withDamageTaken(target, damage)
  const logged = addLog(replaceUnit(battle, hurt), `${attacker.name} hits ${target.name} for ${damage}.`)
  // A special enemy's ability may add to the hit (a boulder's splash, a siphon, a chill).
  const added = onHit(afterHurt(logged, hurt), attacker, hurt, damage)
  // Penelope's spiked club heals her a share of every hit that lands (nothing for anyone else).
  // `damage` is what landed on whoever took it: the target, or Penelope when she guards the target.
  return clubHeal(added, attacker.id, damage)
}
