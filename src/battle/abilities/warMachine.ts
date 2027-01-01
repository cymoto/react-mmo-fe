/**
 * Dr Warmachine, the steam-train boss: what it does after it has rolled
 * forward on the enemy turn (its 'charger' AI always charges the nearest
 * hero, see planCharge in ai/modes/modePlanners.ts).
 *
 * Its 'warMachine' ability (see abilities.ts and its line in BOSSES in
 * src/config/enemies.ts) makes it attack several times a turn, 2 by default.
 * Each attack is its own fight scene, and each one picks its weapon fresh:
 * - Flamethrower: when any hero (or troop) stands right next to it, it sprays
 *   fire over every one of them. Fire is magic damage from its spell power,
 *   so it can't be dodged; a Barrier still takes some off, and a quest's
 *   "shield" halves it.
 * - Long gun: otherwise its turret cannon fires at the hero the AI picked
 *   (an ordinary strike, from up to 6 tiles away). If that hero has fallen
 *   or is out of reach, it fires at the nearest one it can still hit.
 * It stops once nobody is left to hit or the battle is over.
 *
 * Pure: no React, no timers; every roll uses the seeded dice.
 */
import { blockDamage } from '../statusEffects/barrier'
import type { SeededDice } from '../../core/random'
import { addLog, afterHurt, findUnit, livingFighters, replaceUnit, type Battle } from '../battleState'
import { magicDamageFrom, rollDamage, shieldHalved } from '../attacks/combat'
import { distance } from '../grid'
import { withDamageTaken } from '../hitPoints'
import { lineForHit } from '../../uniqueHeroes/combat/talents/faeStatuses'
import { hitTakerOf, takesTheHitLine } from '../../uniqueHeroes/combat/guardLinks'
import { withChangesScene } from '../scenes/scenes'
import { strike } from '../attacks/strike'
import type { BattleUnit } from '../units'
import { livingCartsAndPlayers } from '../ai/senses/sides'
import { canHitFrom } from '../ai/senses/reach'

/** The fight scene's words for the flamethrower ("Dr Warmachine sprays flame"). The effect is picked by them (src/config/effects.ts). */
export const FLAME_ACTION = 'sprays flame'

/** True for a unit with the war machine ability (Dr Warmachine). */
export const isWarMachine = (unit: BattleUnit): boolean => {
  return unit.ability?.kind === 'warMachine'
}

/**
 * The war machine's whole volley for this turn: `shots` attacks, one after
 * another, each with the flamethrower or the gun (see the top of this file).
 * `plannedTargetId` is the hero the AI picked to shoot at.
 */
export const warMachineVolley = (battle: Battle, unitId: string, plannedTargetId: string | null, dice: SeededDice, halved: boolean): Battle => {
  const shots = shotsPerTurn(findUnit(battle, unitId)!)
  let current = battle
  for (let shot = 0; shot < shots; shot++) {
    if (current.result !== 'fighting') break
    current = oneAttack(current, unitId, plannedTargetId, dice, halved)
  }
  return current
}

/** How many attacks it makes each turn (from its ability; 1 for anything else). */
const shotsPerTurn = (unit: BattleUnit): number => {
  return unit.ability?.kind === 'warMachine' ? unit.ability.shots : 1
}

/** One attack: the flamethrower if someone is right next to it, else the gun, else nothing. */
const oneAttack = (battle: Battle, unitId: string, plannedTargetId: string | null, dice: SeededDice, halved: boolean): Battle => {
  const machine = findUnit(battle, unitId)!
  if (flameTargets(battle, machine).length > 0) return flamethrower(battle, machine, dice, halved)
  const target = gunTarget(battle, machine, plannedTargetId)
  return target ? strike(battle, unitId, target.id, dice, { halved }) : battle
}

// ---------------------------------------------------------------------------
// The flamethrower
// ---------------------------------------------------------------------------

/** The heroes (or troops) right next to it: everyone its flamethrower would burn. Never its own side, a cart or a door. */
export const flameTargets = (battle: Battle, machine: BattleUnit): BattleUnit[] => {
  return livingFighters(battle).filter((unit) => distance(unit.tile, machine.tile) === 1)
}

/** Fire over every hero next to it, each with its own damage roll, as one fight scene. */
const flamethrower = (battle: Battle, machine: BattleUnit, dice: SeededDice, halved: boolean): Battle => {
  let after = addLog(battle, `${machine.name} sprays flame!`)
  for (const target of flameTargets(battle, machine)) after = burn(after, machine, target, dice, halved)
  return withChangesScene(battle, after, machine.id, FLAME_ACTION)
}

/** One hero caught in the flame: loses the fire's damage, and the log says if they fell. */
const burn = (battle: Battle, machine: BattleUnit, meant: BattleUnit, dice: SeededDice, halved: boolean): Battle => {
  // Penelope takes the flame meant for the ally she guards, on top of her own (see uniqueHeroes/combat/guardLinks.ts).
  const target = hitTakerOf(battle, meant)
  const noted = target.id === meant.id ? battle : addLog(battle, takesTheHitLine(target, meant))
  const damage = flameDamage(machine, target, dice, halved)
  const hurt = withDamageTaken(target, damage)
  const logged = addLog(replaceUnit(noted, hurt), lineForHit(target, damage, `The flame burns ${target.name} for ${damage}.`))
  return afterHurt(logged, hurt)
}

/** The fire's damage on one hero: magic from its spell power, rolled, halved while shielded, then less any Barrier. */
const flameDamage = (machine: BattleUnit, target: BattleUnit, dice: SeededDice, halved: boolean): number => {
  const rolled = rollDamage(magicDamageFrom(machine.spellPower, target), machine, dice)
  return blockDamage(target, shieldHalved(rolled, halved))
}

// ---------------------------------------------------------------------------
// The gun
// ---------------------------------------------------------------------------

/** Who the gun fires at: the planned hero if it can still hit them, else the nearest one it can hit, else nobody. */
const gunTarget = (battle: Battle, machine: BattleUnit, plannedTargetId: string | null): BattleUnit | undefined => {
  const planned = plannedTargetId ? findUnit(battle, plannedTargetId) : undefined
  if (planned && canShoot(battle, machine, planned)) return planned
  return nearestInReach(battle, machine)
}

/** The hero (or convoy cart) nearest to it that its gun can hit from where it stands, if any (the first listed on a tie). */
const nearestInReach = (battle: Battle, machine: BattleUnit): BattleUnit | undefined => {
  const inReach = livingCartsAndPlayers(battle).filter((unit) => canShoot(battle, machine, unit))
  return inReach.sort((a, b) => distance(a.tile, machine.tile) - distance(b.tile, machine.tile))[0]
}

/** True if the target still stands and the gun can hit it from where the machine is. */
const canShoot = (battle: Battle, machine: BattleUnit, target: BattleUnit): boolean => {
  return target.hp > 0 && canHitFrom(battle.map, machine.tile, machine, target)
}
