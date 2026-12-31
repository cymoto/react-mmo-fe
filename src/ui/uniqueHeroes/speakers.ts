/**
 * Who says a line of a unique hero's dialogue, for the dialogue box (DialogueBox.tsx):
 * their name, their portrait and which side it stands on (see DialogueLine in
 * uniqueHeroes/quests/questTypes.ts for who can speak).
 */
import { dialoguePortraitUrl } from '../art/portraits'
import { UNIQUE_HERO_IDS, UNIQUE_HEROES, type UniqueHeroId } from '../../config/uniqueHeroes'
import type { GameState } from '../../core/gameState'
import { findAdventurer, type Adventurer } from '../../heroes/adventurers'
import { playerHero } from '../../heroes/playerCharacter'
import type { DialogueLine, PortraitSide, UniqueQuest } from '../../uniqueHeroes/quests/questTypes'

/**
 * A speaker's portrait: a picture file (a unique hero's dialogue portrait, with the hero to fall
 * back on while the picture is missing), a hero's round portrait (your own character), or none.
 */
export type SpeakerPortrait = { kind: 'picture'; src: string; hero: Adventurer | null } | { kind: 'hero'; adventurer: Adventurer } | null

/** A line's speaker, ready to draw: the name over the text (null for the narrator), the portrait and its side. */
export interface Speaker {
  name: string | null
  portrait: SpeakerPortrait
  side: PortraitSide
}

/**
 * A unique hero's big dialogue portrait (drawn by the sprite scripts, see public/art/REPLACE-THE-ART.md).
 * It faces right, toward the text, as it stands on the left; on the right the screen mirrors it
 * (see src/sprites/dialoguePortraits.ts).
 */
export const uniqueHeroPortraitSrc = (heroId: UniqueHeroId): string => {
  // A hand-drawn picture in public/art/portraits/custom/ wins over the drawn one.
  return dialoguePortraitUrl(heroId)
}

/** Who says this line, from the quest's cast: the narrator, you, a unique hero, or someone else. */
export const speakerOf = (line: DialogueLine, story: UniqueQuest, state: GameState): Speaker => {
  const side = line.side ?? 'left'
  if (line.speaker === 'narrator') return { name: null, portrait: null, side }
  if (line.speaker === 'you') return yourself(state, side)
  const cast = story.cast ?? {}
  const member = Object.hasOwn(cast, line.speaker) ? cast[line.speaker] : undefined
  // Any unique hero can speak by their id, with or without a cast entry.
  if (!member && isUniqueHeroSpeaker(line.speaker)) return uniqueHeroSpeaker(line.speaker, state, side)
  // An unknown speaker (a typo the data check would catch) just shows their key as a name.
  if (!member) return { name: line.speaker, portrait: null, side }
  if ('uniqueHero' in member) return uniqueHeroSpeaker(member.uniqueHero, state, side)
  return { name: member.name, portrait: member.portrait ? { kind: 'picture', src: member.portrait, hero: null } : null, side }
}

/** True when a speaker's key is a unique hero's id, like 'noelani'. */
const isUniqueHeroSpeaker = (speaker: string): speaker is UniqueHeroId => {
  return (UNIQUE_HERO_IDS as string[]).includes(speaker)
}

/** Your own character: their name and round portrait (or just "You" before there's a character). */
const yourself = (state: GameState, side: PortraitSide): Speaker => {
  const you = playerHero(state)
  return you ? { name: you.name, portrait: { kind: 'hero', adventurer: you }, side } : { name: 'You', portrait: null, side }
}

/** A unique hero: their name from the config, and their dialogue portrait (with them on the roster to fall back on). */
const uniqueHeroSpeaker = (heroId: UniqueHeroId, state: GameState, side: PortraitSide): Speaker => {
  const hero = findAdventurer(state.adventurers, heroId) ?? null
  return { name: UNIQUE_HEROES[heroId].name, portrait: { kind: 'picture', src: uniqueHeroPortraitSrc(heroId), hero }, side }
}

/** The text with your own character's name put in for every {you} ("you" before there's a character). */
export const fillYou = (text: string, state: GameState): string => {
  return text.replaceAll('{you}', playerHero(state)?.name ?? 'you')
}
