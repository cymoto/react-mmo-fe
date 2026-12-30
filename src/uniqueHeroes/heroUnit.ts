/**
 * What a unique hero's battle unit gets beyond a usual hero's (see battle/party/adventurerUnit.ts):
 * the `uniqueHeroId` marker, so combat can find their own abilities, and their own weapon's numbers.
 *
 * For Noelani that's her twin pistols (from src/config/uniqueHeroes.ts): range 5, gunpowder for
 * each shot, and each shot hits 1.5 times as hard as a musket (n). Her attack is worked out like a
 * musket holder's (Strength plus the weapon's attack), with the musket's attack bonus times 1.5:
 * so `attack` on her unit is already one pistol shot's attack. Her gear's upgrade level adds to it
 * (see gearLevels in the config and uniqueGear.ts).
 */
import { UNIQUE_HEROES, type UniqueHeroId } from '../config/uniqueHeroes'
import { uniqueGearAttack } from './uniqueGear'
import { newUniqueAdventurer } from './uniqueHeroes'
import type { BattleUnit } from '../battle/units'
import type { Adventurer } from '../heroes/adventurers'
import type { Stats } from '../heroes/stats'

/** The numbers a unique hero's unit has in place of a usual weapon's. */
export type UniqueHeroStance = Pick<
  BattleUnit,
  'uniqueHeroId' | 'weapon' | 'attack' | 'attackRange' | 'ammo' | 'canParry' | 'counterAttack' | 'cantMoveAndShoot' | 'arcs' | 'noDodge'
>

/**
 * One pistol shot's attack for this unique hero with these fighting stats: Strength, plus what their
 * own gear adds at its current level (the pistols' musket-times-1.5 attack plus the level's attack,
 * see uniqueGear.ts). Pass no adventurer to get level 1.
 */
export const pistolAttack = (heroId: UniqueHeroId, stats: Stats, adventurer?: Adventurer): number => {
  return stats.strength + uniqueGearAttack(adventurer ?? { ...newUniqueAdventurer(heroId), uniqueHeroId: heroId })
}

/** A unique hero's own stance for battle (their weapon's numbers and their marker), or nothing for anyone else. */
export const uniqueHeroStance = (adventurer: Adventurer, stats: Stats): Partial<UniqueHeroStance> => {
  const heroId = adventurer.uniqueHeroId
  if (!heroId) return {}
  const { pistols } = UNIQUE_HEROES[heroId]
  return {
    uniqueHeroId: heroId,
    // Her pistols aren't an armory item, so the unit holds no armory weapon.
    weapon: null,
    attack: pistolAttack(heroId, stats, adventurer),
    attackRange: pistols.range,
    ammo: { kind: 'gunpowder', perAttack: pistols.gunpowderPerShot },
    // Pistols don't block a sword, hit back, or need her to stand still to shoot.
    canParry: false,
    counterAttack: false,
    cantMoveAndShoot: false,
    arcs: false,
    noDodge: false,
  }
}
