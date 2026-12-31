/**
 * The plain parts of a fight card (FightCard.tsx and FightStage.tsx): its
 * background picture, who stands on it, which way each fighter faces (and the
 * classes that say so), which animation row the one acting plays, and the key
 * that gives each parry a fresh card.
 */
import { findUnit, type Battle } from '../../../battle/battleState'
import { isSelfOnly, type FightScene, type SceneResult, type Terrain } from '../../../battle/scenes/scenes'
import type { BattleUnit } from '../../../battle/units'
import { attackRowFor } from '../../../sprites/attackRows'
import { isDrawnFacingRight } from '../../../sprites/unitSprites'
import { SPRITE_LAYOUT } from '../../art/sprites'

/** Which side of the card a fighter stands on: the one acting on the left, the ones affected on the right. */
export type FighterRole = 'attacker' | 'defender'

/** The terrain picture used as the card's background. */
const BACKGROUNDS: Record<Terrain, string> = {
  plains: '/art/tiles/grass.svg',
  mountain: '/art/tiles/mountain.svg',
  lake: '/art/tiles/lake.svg',
  forest: '/art/tiles/forest.svg',
  // A boarding battle, on a ship's deck.
  deck: '/art/tiles/deck.svg',
}

/** Each weapon's attack row (swing, shoot-bow, shoot-gun or cast), from layout.json. */
const WEAPON_ROWS: Record<string, string> = Object.fromEntries(SPRITE_LAYOUT.weapons.map((weapon) => [weapon.id, weapon.row]))

/** The card's background picture for the ground the fight happens on. */
export const backgroundFor = (terrain: Terrain): string => {
  return BACKGROUNDS[terrain]
}

/** The animation row the one acting plays (like "swing", "shoot-bow" or "cast"), from what it did ("attacks", "casts Heal"). */
export const actingRow = (actor: BattleUnit, action: string): string => {
  return attackRowFor(actor, action, WEAPON_ROWS)
}

/**
 * True when a fighter's picture has to be mirrored to face the other side of the card.
 * Heroes, troops and bandits are drawn facing right and other enemies facing left (see
 * isDrawnFacingRight), so one facing left on the left (attacking) or facing right on the right
 * (defending) gets turned round. A cart or door faces nobody, so it's never turned.
 */
export const facesWrongWay = (role: FighterRole, unit: BattleUnit): boolean => {
  if (unit.structure) return false
  return role === 'attacker' ? !isDrawnFacingRight(unit) : isDrawnFacingRight(unit)
}

/**
 * A fighter's classes: its side of the card, "fighter-in-place" when it stays put instead of
 * jumping, "fighter-smash" when it smashes with a great hammer (its own motion, see hammerSmash.ts),
 * "fighter-guard-leap" when Penelope leaps in front of the ally she guards to take the hit, and
 * "fighter-bystander" for that ally standing behind her (effects don't fly at a bystander, see SceneEffect.tsx).
 */
export const fighterClass = (role: FighterRole, stayPut: boolean, smash = false, leapIn = false, bystander = false): string => {
  const extras = [stayPut && 'fighter-in-place', smash && 'fighter-smash', leapIn && 'fighter-guard-leap', bystander && 'fighter-bystander']
  return ['fighter', `fighter-${role}`, ...extras.filter(Boolean)].join(' ')
}

/** The ally a scene result's hit was taken for (Penelope's Bodyguard), if it's still in the battle; undefined for any other result. */
export const guardedAllyOf = (battle: Battle, result: SceneResult): BattleUnit | undefined => {
  return result.guardedFor ? findUnit(battle, result.guardedFor) : undefined
}

/** The classes of a fighter's picture: "fighter-mirrored" is added when it has to be turned round (see facesWrongWay). */
export const fighterBodyClass = (role: FighterRole, unit: BattleUnit): string => {
  return facesWrongWay(role, unit) ? 'fighter-body fighter-mirrored' : 'fighter-body'
}

/**
 * Each one a scene affected, with what happened to it, to stand on the right. Anyone no
 * longer in the battle is left out. Cast on yourself, nobody stands there: the caster's
 * own result shows under them on the left instead (see selfResult).
 */
export const affectedUnits = (battle: Battle, scene: FightScene): { unit: BattleUnit; result: SceneResult }[] => {
  if (isSelfOnly(scene)) return []
  return scene.results.flatMap((result) => {
    const unit = findUnit(battle, result.unitId)
    return unit ? [{ unit, result }] : []
  })
}

/** What happened to the one acting when they cast on themselves (shown under them), or null for any other scene. */
export const selfResult = (scene: FightScene): SceneResult | null => {
  return isSelfOnly(scene) ? scene.results[0] : null
}

/**
 * Different for every parry, so each gets a fresh prompt: within one enemy turn each attacker
 * goes once, and the enemies still to act get fewer each time. (The log can't be used: it stops
 * growing once it holds LOG_LINES_KEPT lines.) Only called while a parry is waiting.
 */
export const parryKey = (battle: Battle): string => {
  const { attackerId, targetId, enemiesLeft } = battle.parry!
  return `${battle.turn}-${attackerId}-${targetId}-${enemiesLeft.length}`
}
