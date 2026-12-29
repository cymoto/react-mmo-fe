/**
 * Riflemen: musket fire between ships up close.
 *
 * A ship within RIFLE_RANGE of an enemy can fire its rifles. The range counts
 * straight steps only (up, down, left, right), so with RIFLE_RANGE 1 the two
 * ships must sit side by side, sharing a side, never corner to corner (n).
 * Each rifleman has a RIFLE_KILL_CHANCE to kill one man on the other ship.
 * Riflemen are shot first; once the other ship has none left, the rest of the hits kill
 * crew (n). Then the other ship's surviving riflemen shoot back once, the
 * same way, unless they already fired this turn: riflemen fire once a turn,
 * and shooting back counts (n). Wall cannons have nobody aboard, so riflemen
 * never aim at them.
 */
import { riflemenCount } from './words'
import { distance } from '../battle/grid'
import { RIFLE_KILL_CHANCE, RIFLE_RANGE } from '../config/naval'
import type { SeededDice } from '../core/random'
import type { VolleyResult } from './events'
import { canStillAct, findShip, opponentOf, shipsOf, withEvent, withLog, withShip, type NavalBattle } from './navalBattle'
import { isWallCannon } from './shipKinds'
import type { Ship } from './ships'

/** The men a volley can hit: riflemen first, then crew. */
interface Men {
  riflemen: number
  crew: number
}

/** Rolls a volley: each shot under RIFLE_KILL_CHANCE kills one rifleman, or one of the crew once the riflemen are gone. */
export const rollVolley = (shots: number, target: Men, dice: SeededDice): VolleyResult => {
  let hits = 0
  for (let shot = 0; shot < shots; shot++) if (dice.next() < RIFLE_KILL_CHANCE) hits++
  const riflemenKilled = Math.min(hits, target.riflemen)
  const crewKilled = Math.min(hits - riflemenKilled, target.crew)
  return { shots, hits, riflemenKilled, crewKilled }
}

/** The men left after a volley. */
const afterVolley = <T extends Men>(men: T, volley: VolleyResult): T => {
  return { ...men, riflemen: men.riflemen - volley.riflemenKilled, crew: men.crew - volley.crewKilled }
}

/** True if the ship's riflemen can fire now: it has some, and they haven't fired this turn. */
export const canFireRifles = (battle: NavalBattle, ship: Ship): boolean => {
  return canStillAct(battle, ship) && ship.riflemen > 0 && !ship.riflesFired
}

/** The other side's ships close enough for the riflemen to shoot (never a wall cannon). `distance` counts straight steps, so a diagonal tile is 2 away. */
export const rifleTargets = (battle: NavalBattle, ship: Ship): Ship[] => {
  if (!canFireRifles(battle, ship)) return []
  return shipsOf(battle, opponentOf(ship.side)).filter((target) => !isWallCannon(target) && distance(ship.tile, target.tile) <= RIFLE_RANGE)
}

/** Fires the ship's rifles at a target, and the target's survivors shoot back. Hands back the same battle if it can't. */
export const fireRifles = (battle: NavalBattle, shipId: string, targetId: string, dice: SeededDice): NavalBattle => {
  const shooter = findShip(battle, shipId)
  const target = findShip(battle, targetId)
  if (!shooter || !target || !rifleTargets(battle, shooter).includes(target)) return battle
  const volley = rollVolley(shooter.riflemen, target, dice)
  const hitTarget = afterVolley(target, volley)
  const canReply = hitTarget.riflemen > 0 && !target.riflesFired
  const reply = canReply ? rollVolley(hitTarget.riflemen, shooter, dice) : null
  const shotShooter = reply ? afterVolley(shooter, reply) : shooter
  let next = withShip(battle, { ...shotShooter, riflesFired: true })
  next = withShip(next, canReply ? { ...hitTarget, riflesFired: true } : hitTarget)
  next = withLog(next, volleyLine(shooter.name, target.name, volley), ...(reply ? [volleyLine(target.name, shooter.name, reply)] : []))
  return withEvent(next, {
    kind: 'rifles',
    shipId,
    targetId,
    shooterName: shooter.name,
    targetName: target.name,
    shooterSide: shooter.side,
    shooterRiflemen: shooter.riflemen,
    targetRiflemen: target.riflemen,
    volley,
    reply,
  })
}

/** The battle log's line for a rifle volley: who fired at whom, and who fell. */
const volleyLine = (shooterName: string, targetName: string, volley: VolleyResult): string => {
  return `${shooterName}'s ${riflemenCount(volley.shots)} fire at ${targetName}: ${riflemenCount(volley.riflemenKilled)} and ${volley.crewKilled} crew fall.`
}
