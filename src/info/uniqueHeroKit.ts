/**
 * A unique hero's kit in plain words (Noelani's twin pistols and Dash; Vairess's punch, flying and
 * Fae talents; Penelope's club, slow walk and Bodyguard), one line each, read from
 * src/config/uniqueHeroes.ts and src/config/faeTalents.ts. The Info tab's Unique heroes section
 * (uniqueHeroEntries.ts) and the Unique heroes preview (ui/info/previews/) both show these lines.
 */
import { percentText } from '../core/percentText'
import { UNIQUE_HEROES, type UniqueHeroConfig, type UniqueHeroId } from '../config/uniqueHeroes'
import { FAE_TALENTS, type FaeTalent } from '../config/faeTalents'
import { twinPistolsAttack, uniqueWeaponAttack } from '../uniqueHeroes/uniqueGear'
import { capitalize } from './infoEntry'

/**
 * The hero's weapon and skills in plain words, from the config, one line each, for whatever their kit
 * has: the twin pistols and Dash (Noelani), the punch, flying and each Fae talent (Vairess), or the
 * club, the slow walk and Bodyguard (Penelope).
 */
export const abilityLines = (heroId: UniqueHeroId): string[] => {
  const hero = UNIQUE_HEROES[heroId]
  return [
    ...pistolLines(hero),
    ...fistLines(hero),
    ...clubLines(hero),
    ...moveLines(hero),
    ...flyingLines(hero),
    ...dashLines(hero),
    ...bodyguardLines(hero),
    ...talentLines(hero),
  ]
}

/** The twin pistols' line, or none for a hero without them. */
const pistolLines = (hero: UniqueHeroConfig): string[] => {
  const { pistols } = hero
  if (!pistols) return []
  return [
    `${pistols.name}: each shot reaches ${pistols.range} tiles and hits ${pistols.musketDamageTimes}x as hard as a musket ` +
      `(attack +${twinPistolsAttack(hero)} at gear level 1, plus Strength). ${pistols.shotsPerTurn} shots a turn, at one enemy or two, ` +
      `moving between and after them. Each shot uses ${pistols.gunpowderPerShot} gunpowder. No parry and no counter attack.`,
  ]
}

/** The punch's line (her lunge and one strike), or none for a hero without fists. */
const fistLines = (hero: UniqueHeroConfig): string[] => {
  const { fists } = hero
  if (!fists) return []
  return [
    `${fists.name}: she lunges up to ${fists.lungeTiles} tiles in a straight line (through anyone and over lakes, never through ` +
      `mountains or walls) to land next to an enemy, then punches once through the strike game (attack +${uniqueWeaponAttack(hero)} ` +
      `at gear level 1, plus ${capitalize(fists.attackStat)}). One punch a turn, walking before and after it. Can be dodged; ` +
      `she can't parry, but she counter attacks in melee.`,
  ]
}

/** The club's line (one heavy smash that heals her), or none for a hero without a club. */
const clubLines = (hero: UniqueHeroConfig): string[] => {
  const { club } = hero
  if (!club) return []
  return [
    `${club.name}: one heavy smash at the next tile through the great hammer’s hard strike game (attack +${uniqueWeaponAttack(hero)} ` +
      `at gear level 1, plus ${capitalize(club.attackStat)}). Every hit heals ${hero.name} ${percentText(club.healShare)} of the ` +
      `damage it did (at least 1), never past her most HP. Can be dodged; she can’t parry and doesn’t counter attack.`,
  ]
}

/** The line for a hero who walks further or less far than usual, or none for one who walks the usual range. */
const moveLines = (hero: UniqueHeroConfig): string[] => {
  const bonus = hero.moveBonus ?? 0
  if (bonus === 0) return []
  const tiles = Math.abs(bonus) === 1 ? 'tile' : 'tiles'
  return [`${hero.name} walks ${Math.abs(bonus)} ${tiles} ${bonus < 0 ? 'less' : 'more'} than other heroes with her Agility.`]
}

/** Bodyguard's line, or none for a hero without it. */
const bodyguardLines = (hero: UniqueHeroConfig): string[] => {
  const { bodyguard } = hero
  if (!bodyguard) return []
  return [
    `${bodyguard.name}: ${hero.name} guards an ally standing next to her (up, down, left or right) until the start of your next turn: ` +
      `every hit meant for them lands on her instead, against her own defense and dodge. Once a turn, instead of attacking; ` +
      `it ends if either of them leaves the other's side or falls.`,
  ]
}

/** The flying line, or none for a hero who walks. */
const flyingLines = (hero: UniqueHeroConfig): string[] => {
  return hero.flies ? [`${hero.name} flies over lakes and mountains like a drake; village walls still stop her.`] : []
}

/** Dash's line, or none for a hero without Dash. */
const dashLines = (hero: UniqueHeroConfig): string[] => {
  const { dash } = hero
  if (!dash) return []
  const uses = howOften(dash.cooldownTurns)
  return [
    `${dash.name}: up to ${dash.maxTiles} tiles in a straight line (up, down, left or right), through enemies and allies and over lakes ` +
      `without hurting anyone, never through mountains or walls, onto a free tile. ${capitalize(uses)}; ${hero.name} can still shoot ` +
      `and walk the rest of the move after it.`,
  ]
}

/** The Fae talents: one line for the one-action rule, then one line per talent with how long it lasts and its wait. None without talents. */
const talentLines = (hero: UniqueHeroConfig): string[] => {
  const talents = hero.talents ?? []
  if (talents.length === 0) return []
  const rule =
    `Fae talents (in place of spells and miracles): free and instant, with only a wait between uses. Each turn ${hero.name} ` +
    `either punches or uses one Fae talent, never both; she can still walk after a talent.`
  return [rule, ...talents.map((id) => talentLine(FAE_TALENTS[id]))]
}

/** One talent in a line, like "Fairydust: lasts 3 turns; once every 6 turns." */
const talentLine = (talent: FaeTalent): string => {
  const lasts = talent.durationTurns > 0 ? `lasts ${talent.durationTurns} turns; ` : ''
  return `${talent.name}: ${lasts}${howOften(talent.cooldownTurns)}.`
}

/** How often a skill with this wait can be used, in words: "once every 3 turns", "once a turn", or "no limit on how often" for no wait. */
const howOften = (cooldownTurns: number): string => {
  if (cooldownTurns <= 0) return 'no limit on how often'
  return cooldownTurns === 1 ? 'once a turn' : `once every ${cooldownTurns} turns`
}
