/**
 * The rules behind the Unique heroes preview (see UniqueHeroesPreview.tsx): walking through a
 * unique hero's quest scene by scene, and the hero's gear and abilities in plain words.
 *
 * The preview never touches the real game. Where the quest's rules go through the game state
 * (advanceUniqueQuest in uniqueHeroes/quests/questScenes.ts), this file only follows the quest's
 * data: which scene comes next, and what a choice would do. A battle is skipped as if it was won.
 * Plain functions with no React, so they can be tested on their own.
 */
import { UNIQUE_HEROES, type UniqueHeroConfig, type UniqueHeroId } from '../../../config/uniqueHeroes'
import { FAE_TALENTS, type FaeTalent } from '../../../config/faeTalents'
import { ENEMIES } from '../../../config/enemies'
import { createNewGame, type GameState } from '../../../core/gameState'
import { newAdventurer } from '../../../heroes/adventurers'
import { DEFAULT_HERO_LOOK } from '../../../heroes/heroLook'
import { startingCharacterStats } from '../../../heroes/playerCharacter'
import { checkLine, choiceAfterCheck } from '../../../uniqueHeroes/quests/choiceChecks'
import { effectLines } from '../../../uniqueHeroes/quests/choiceEffects'
import { questChainOf, UNIQUE_QUESTS } from '../../../uniqueHeroes/quests/questBook'
import type { BattleScene, EventScene, Scene, SceneChoice, SceneId, UniqueQuest } from '../../../uniqueHeroes/quests/questTypes'
import { twinPistolsAttack, uniqueGearLines, uniqueWeaponAttack, type UniqueGearLine } from '../../../uniqueHeroes/uniqueGear'
import { newUniqueAdventurer } from '../../../uniqueHeroes/uniqueHeroes'
import { capitalize } from '../../shared/text/capitalize'

// ---------------------------------------------------------------------------
// Walking through a quest
// ---------------------------------------------------------------------------

/** Where the preview is: the scene showing (null once the quest is won), and what the last choice did. */
export interface DialoguePreviewStep {
  sceneId: SceneId | null
  notes: string[]
}

/** Every quest of the unique hero's chain, in step order, straight from the quest files (a new file shows up here by itself). */
export const questsOfHero = (heroId: UniqueHeroId, book: Record<string, UniqueQuest> = UNIQUE_QUESTS): UniqueQuest[] => {
  return questChainOf(heroId, book)
}

/** A quest as the quest picker lists it: its step and name, like "1. the blue-haired gunslinger (noelani-1)". */
export const questPickerLabel = (quest: UniqueQuest): string => {
  return `${quest.step}. ${quest.name} (${quest.id})`
}

/** Every scene's id in the quest, its start scene first, for the scene picker. */
export const previewSceneIds = (story: UniqueQuest): SceneId[] => {
  return [story.start, ...Object.keys(story.scenes).filter((id) => id !== story.start)]
}

/** The preview at a scene (the quest's start scene if none is picked), with no notes yet. */
export const startPreview = (story: UniqueQuest, sceneId: SceneId = story.start): DialoguePreviewStep => {
  return { sceneId, notes: [] }
}

/** The scene the preview is at, or undefined once the quest is won (or for an id the quest doesn't have). */
export const previewScene = (story: UniqueQuest, step: DialoguePreviewStep): Scene | undefined => {
  const { sceneId } = step
  return sceneId !== null && Object.hasOwn(story.scenes, sceneId) ? story.scenes[sceneId] : undefined
}

/**
 * The preview after going on from its scene: where the picked choice leads (with what it did as
 * notes), or the scene's next one. A battle goes on as if it was won. A choice with a stat check
 * goes on as if the check passed, or as if it failed when `checkFails` is true (nothing is rolled).
 * With choices showing and none of them picked, nothing changes. Once the quest is won, it stays won.
 */
export const goOnInPreview = (story: UniqueQuest, step: DialoguePreviewStep, choice?: number, checkFails = false): DialoguePreviewStep => {
  const scene = previewScene(story, step)
  if (!scene) return { sceneId: null, notes: [] }
  if (scene.kind === 'battle') return { sceneId: scene.next, notes: [] }
  const choices = scene.choices ?? []
  if (choices.length === 0) return { sceneId: scene.next ?? null, notes: [] }
  // "?? -1" turns a missing choice into one that's never in the list.
  const picked = choices[choice ?? -1]
  if (!picked) return step
  const outcome = choiceAfterCheck(picked, !checkFails)
  const checkLines = picked.check ? [checkLine(picked.check, !checkFails)] : []
  return { sceneId: outcome.next, notes: [...checkLines, ...choiceNotes(outcome)] }
}

/** What a choice did, as the game would show it at the top of the next scene: its own lines, then its HP and reward changes. */
const choiceNotes = (choice: SceneChoice): string[] => {
  return [...(choice.result ?? []), ...effectLines(choice.effects ?? {})]
}

/** A battle or event scene in one line: "Battle: the Rattlesnake Gang (Bandit, Bandit, ...)" or "Event: The canyon climb". */
export const sceneCardLine = (scene: BattleScene | EventScene): string => {
  if (scene.kind === 'event') return `Event: ${scene.title}`
  const enemies = scene.enemies.map((enemy) => enemy.name ?? ENEMIES[enemy.kind]?.name ?? enemy.kind)
  return `Battle: ${scene.foe} (${enemies.join(', ')})`
}

/** The made-up name of the sample character of your own who speaks as "you" in the preview (a guess). */
export const PREVIEW_YOU_NAME = 'Rowan'

/**
 * A throwaway game for the dialogue box's speakers: a sample character of your own (so "you" lines
 * have a name and a portrait, and {you} is filled in) and the unique hero on the roster. It is never
 * sent to the game or saved.
 */
export const previewSampleState = (heroId: UniqueHeroId): GameState => {
  const you = newAdventurer('preview-you', PREVIEW_YOU_NAME, startingCharacterStats(), DEFAULT_HERO_LOOK)
  return { ...createNewGame(0), adventurers: [you, newUniqueAdventurer(heroId)], playerHeroId: you.id }
}

// ---------------------------------------------------------------------------
// The hero's gear and abilities
// ---------------------------------------------------------------------------

/** One gear level as the preview lists it: the level, its upgrade price in copper, and the weapon and outfit at that level. */
export interface GearLevelRow {
  level: number
  price: number
  weapon: UniqueGearLine
  armor: UniqueGearLine
}

/** The hero's gear at every level, 1 to the top, read through the same rules the Barracks uses. */
export const gearLevelRows = (heroId: UniqueHeroId): GearLevelRow[] => {
  return UNIQUE_HEROES[heroId].gearLevels.map((gearLevel, index) => {
    const level = index + 1
    const lines = uniqueGearLines({ ...newUniqueAdventurer(heroId), uniqueGearLevel: level })!
    return { level, price: gearLevel.price, ...lines }
  })
}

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
      `at gear level 1, plus ${capitalize(club.attackStat)}). Every hit heals ${hero.name} ${Math.round(club.healShare * 100)}% of the ` +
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
