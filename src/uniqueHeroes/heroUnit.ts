/**
 * What a unique hero's battle unit gets beyond a usual hero's (see battle/party/adventurerUnit.ts):
 * the `uniqueHeroId` marker, so combat can find their own abilities, and their own weapon's numbers.
 * Which numbers depends on their kit in src/config/uniqueHeroes.ts (their "stance"):
 *
 * - Twin pistols (Noelani): range 5, gunpowder for each shot, and each shot hits 1.5 times as hard
 *   as a musket (n). Her attack is worked out like a musket holder's (Strength plus the weapon's
 *   attack), with the musket's attack bonus times 1.5: so `attack` on her unit is already one
 *   pistol shot's attack.
 * - Fists (Vairess): she punches the next tile (after a lunge, see combat/lunge.ts) with Agility
 *   plus her gauntlets' bonus (n: +6). She can't parry, but she counter attacks in melee (n).
 *
 * Either way the gear's upgrade level adds to the attack (see gearLevels in the config and
 * uniqueGear.ts). On top of the weapon, a kit can say she flies (`flies`, like a drake: over lakes
 * and mountains, see battle/board/flying.ts) and list her Fae talents (`talents`, copied onto her
 * unit so the talent rules in combat/talents/ can find them).
 */
import { UNIQUE_HEROES, type TwinPistols, type UniqueHeroId } from '../config/uniqueHeroes'
import { uniqueGearAttack } from './uniqueGear'
import { newUniqueAdventurer } from './uniqueHeroes'
import type { BattleUnit } from '../battle/units'
import type { Adventurer } from '../heroes/adventurers'
import type { Stats } from '../heroes/stats'

/** The numbers a unique hero's unit has in place of a usual weapon's. */
export type UniqueHeroStance = Pick<
  BattleUnit,
  | 'uniqueHeroId'
  | 'weapon'
  | 'attack'
  | 'attackRange'
  | 'minAttackRange'
  | 'ammo'
  | 'canParry'
  | 'counterAttack'
  | 'cantMoveAndShoot'
  | 'arcs'
  | 'noDodge'
  | 'flies'
  | 'talents'
>

/** The weapon part of a stance: everything but the marker, flying and talents. */
type WeaponPart = Omit<UniqueHeroStance, 'uniqueHeroId' | 'flies' | 'talents'>

/** The adventurer to read the gear level from: the one given, or a fresh level 1 copy of the hero. */
const geared = (heroId: UniqueHeroId, adventurer?: Adventurer): Adventurer => {
  return adventurer ?? { ...newUniqueAdventurer(heroId), uniqueHeroId: heroId }
}

/**
 * One pistol shot's attack for this unique hero with these fighting stats: Strength, plus what their
 * own gear adds at its current level (the pistols' musket-times-1.5 attack plus the level's attack,
 * see uniqueGear.ts). Pass no adventurer to get level 1.
 */
export const pistolAttack = (heroId: UniqueHeroId, stats: Stats, adventurer?: Adventurer): number => {
  return stats.strength + uniqueGearAttack(geared(heroId, adventurer))
}

/**
 * One punch's attack for this unique hero with these fighting stats: the stat their fists hit with
 * (n: Agility), plus their gauntlets' bonus and the gear level's attack (see uniqueGear.ts).
 * Pass no adventurer to get level 1.
 */
export const fistAttack = (heroId: UniqueHeroId, stats: Stats, adventurer?: Adventurer): number => {
  const stat = UNIQUE_HEROES[heroId].fists?.attackStat ?? 'strength'
  return stats[stat] + uniqueGearAttack(geared(heroId, adventurer))
}

/** A unique hero's own stance for battle (their weapon's numbers and their marker), or nothing for anyone else. */
export const uniqueHeroStance = (adventurer: Adventurer, stats: Stats): Partial<UniqueHeroStance> => {
  const heroId = adventurer.uniqueHeroId
  if (!heroId) return {}
  const hero = UNIQUE_HEROES[heroId]
  return {
    uniqueHeroId: heroId,
    ...weaponPart(heroId, adventurer, stats),
    // Only set when the kit has them, so everyone else's unit stays exactly as it was.
    ...(hero.flies ? { flies: true } : {}),
    // A copy, so a change to the unit's list never touches the config.
    ...(hero.talents ? { talents: [...hero.talents] } : {}),
  }
}

/** The weapon numbers for whichever weapon the hero's kit has: fists or twin pistols (or nothing special). */
const weaponPart = (heroId: UniqueHeroId, adventurer: Adventurer, stats: Stats): Partial<WeaponPart> => {
  const { fists, pistols } = UNIQUE_HEROES[heroId]
  if (fists) return fistsPart(fistAttack(heroId, stats, adventurer))
  if (pistols) return pistolsPart(pistols, pistolAttack(heroId, stats, adventurer))
  return {}
}

/** Twin pistols: they don't block a sword, hit back, or need her to stand still to shoot. */
const pistolsPart = (pistols: TwinPistols, attack: number): WeaponPart => {
  return {
    // Her pistols aren't an armory item, so the unit holds no armory weapon.
    weapon: null,
    attack,
    attackRange: pistols.range,
    minAttackRange: 1,
    ammo: { kind: 'gunpowder', perAttack: pistols.gunpowderPerShot },
    canParry: false,
    counterAttack: false,
    cantMoveAndShoot: false,
    arcs: false,
    noDodge: false,
  }
}

/** Fists: a punch at the next tile (her lunge gets her there, see combat/lunge.ts), no ammo; no parry, but she hits back at a melee hit (n). */
const fistsPart = (attack: number): WeaponPart => {
  return {
    // Her gauntlets aren't an armory item either.
    weapon: null,
    attack,
    attackRange: 1,
    minAttackRange: 1,
    ammo: null,
    canParry: false,
    counterAttack: true,
    cantMoveAndShoot: false,
    arcs: false,
    noDodge: false,
  }
}
