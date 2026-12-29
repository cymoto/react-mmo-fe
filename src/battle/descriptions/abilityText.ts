/**
 * Enemy abilities in words: the line the Info tab (and the unit popup) shows
 * for each ability, with its numbers. The abilities are in ../abilities/abilities.ts.
 */
import type { EnemyAbility } from '../abilities/abilities'
import { POISON_HP_SHARE, POISON_TURNS, SLOW_MOVE_CUT } from '../../config/combat'
import { FLAME_BREATH_MIN_TARGETS } from '../../config/dragon'

/** A line for the Info tab, like "Life drain: instead of attacking, takes 2 HP from...". */
export const describeAbility = (ability: EnemyAbility): string => {
  switch (ability.kind) {
    case 'lifeDrain':
      return `Life drain: instead of attacking, takes ${ability.amount} HP from every hero within ${ability.range} squares and heals itself by the total`
    case 'blast':
      return `Blast: instead of attacking, blows up, hitting every unit within ${ability.radius} square (its allies too), and falls`
    case 'regenerate':
      return `Regenerates: heals ${ability.amount} HP at the start of each of its turns`
    case 'splash':
      return `Boulder: a hit also lands on the target's allies next to it, for ${percent(ability.share)} of the damage`
    case 'siphon':
      return `Siphon: heals itself for ${percent(ability.share)} of the damage it does`
    case 'chill':
      return `Chill: each hit also drains ${ability.mp} MP from the target`
    case 'warMachine':
      return `War machine: attacks ${ability.shots} times each turn: its long gun, or, with a hero right next to it, a flamethrower that burns every hero next to it (fire from its spell power, can't be dodged)`
    case 'poison':
      return `Poison: a hit also poisons the target, who loses ${percent(POISON_HP_SHARE)} of their most HP at the start of each of their turns for ${POISON_TURNS} turns (a new bite starts it over; it doesn't stack)`
    case 'slow':
      return `Frost bite: a hit also slows the target, who walks ${SLOW_MOVE_CUT} fewer tiles on their next turn`
    case 'summon':
      return `Raise the dead: on each of its turns, raises ${ability.perTurn} ${plural(ability.summons, ability.perTurn)} on open tiles next to it (or up to ${ability.reach} tiles away), until ${ability.maxLiving} of its ${plural(ability.summons, 2)} are standing. A new ${ability.summons} acts from the next enemy turn`
    case 'pistolAndSword':
      return `Pistol and sword: each turn fires its pistol (up to ${ability.pistolRange} squares, ${ability.pistolAttack} attack) at the weakest hero in reach and strikes with its sword at another next to it, both in the same turn`
    case 'flameBreath':
      return `Flame breath: when it can catch ${FLAME_BREATH_MIN_TARGETS} or more heroes, breathes fire over the ${ability.size} x ${ability.size} square next to it instead of clawing, burning every hero there (magic, can't be dodged)`
  }
}

/**
 * The line for your default captain's pistol and sword (see battle/boarding/captainTurn.ts): on your side
 * they're two actions in his menu, so his line says how to use them.
 */
export const describeCaptainWeapons = (pistolRange: number, pistolAttack: number): string => {
  return `Pistol and sword: Shoot fires his pistol (up to ${pistolRange} squares, ${pistolAttack} attack, through the aiming game) and Attack swings his sword at someone next to him. Each once a turn, at the same enemy or different ones, in either order, and he can walk the rest of his move between them`
}

/** "thrall" for 1, "thralls" for any other count. */
const plural = (word: string, count: number): string => {
  return count === 1 ? word : `${word}s`
}

/** 0.5 -> "50%". */
const percent = (share: number): string => {
  return `${Math.round(share * 100)}%`
}
