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
 * - Spiked club (Penelope): she smashes the next tile with Strength plus her club's bonus (n: +14).
 *   She can't parry and doesn't counter attack (n). Her hits heal her (see combat/clubHeal.ts), and
 *   her strike game is the Great Hammer's (see strikeDifficultyOf in battle/minigames/strikeAttempt.ts).
 *
 * Either way the gear's upgrade level adds to the attack (see gearLevels in the config and
 * uniqueGear.ts). On top of the weapon, a kit can say she flies (`flies`, like a drake: over lakes
 * and mountains, see battle/board/flying.ts) and list her Fae talents (`talents`, copied onto her
 * unit so the talent rules in combat/talents/ can find them), and `moveBonus` changes how far she
 * walks (n: Penelope -1, she's heavy; never below 1 tile).
 */
import { UNIQUE_HEROES, type TwinPistols, type UniqueHeroId } from '../config/uniqueHeroes'
import { moveRangeFor } from '../battle/units'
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
  | 'moveRange'
>

/** The weapon part of a stance: everything but the marker, flying, talents and the move. */
type WeaponPart = Omit<UniqueHeroStance, 'uniqueHeroId' | 'flies' | 'talents' | 'moveRange'>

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

/**
 * One smash's attack for this unique hero with these fighting stats: the stat their club hits with
 * (n: Strength), plus the club's bonus and the gear level's attack (see uniqueGear.ts).
 * Pass no adventurer to get level 1.
 */
export const clubAttack = (heroId: UniqueHeroId, stats: Stats, adventurer?: Adventurer): number => {
  const stat = UNIQUE_HEROES[heroId].club?.attackStat ?? 'strength'
  return stats[stat] + uniqueGearAttack(geared(heroId, adventurer))
}

/** The fewest tiles a hero with a move bonus still walks, however low the bonus takes it. */
const LEAST_MOVE = 1

/** How far a hero with a `moveBonus` walks: the usual range for her Agility plus the bonus, at least LEAST_MOVE. */
const movePart = (bonus: number | undefined, stats: Stats): Partial<UniqueHeroStance> => {
  if (bonus === undefined) return {}
  return { moveRange: Math.max(LEAST_MOVE, moveRangeFor(stats.agility) + bonus) }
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
    ...movePart(hero.moveBonus, stats),
  }
}

/** The weapon numbers for whichever weapon the hero's kit has: fists, a club or twin pistols (or nothing special). */
const weaponPart = (heroId: UniqueHeroId, adventurer: Adventurer, stats: Stats): Partial<WeaponPart> => {
  const { fists, pistols, club } = UNIQUE_HEROES[heroId]
  if (fists) return fistsPart(fistAttack(heroId, stats, adventurer))
  if (club) return clubPart(clubAttack(heroId, stats, adventurer))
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

/** A spiked club: a smash at the next tile, no ammo; no parry and no counter attack (n). */
const clubPart = (attack: number): WeaponPart => {
  return {
    // Her club isn't an armory item either.
    weapon: null,
    attack,
    attackRange: 1,
    minAttackRange: 1,
    ammo: null,
    canParry: false,
    counterAttack: false,
    cantMoveAndShoot: false,
    arcs: false,
    noDodge: false,
  }
}
