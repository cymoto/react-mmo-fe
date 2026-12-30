/**
 * A speaker's portrait in the dialogue box: a picture file (a unique hero's big dialogue
 * portrait, mirrored when they stand on the right so they face the text), or a hero's round
 * portrait (your own character). If a unique hero's picture is missing or won't load, their
 * round hero portrait stands in, so the box never shows a broken image.
 */
import { useState } from 'react'
import { isPortraitMirrored } from '../../sprites/dialoguePortraits'
import type { PortraitSide } from '../../uniqueHeroes/quests/questTypes'
import { HeroPortrait } from '../shared/HeroPortrait'
import type { SpeakerPortrait } from './speakers'

export const DialoguePortrait = ({ portrait, name, side }: { portrait: NonNullable<SpeakerPortrait>; name: string; side: PortraitSide }) => {
  // Set once the picture fails to load (an onError from the <img>), so the fallback shows instead.
  const [broken, setBroken] = useState(false)
  if (portrait.kind === 'hero') return <RoundPortrait adventurer={portrait.adventurer} />
  if (broken) return portrait.hero ? <RoundPortrait adventurer={portrait.hero} /> : null
  return (
    <img
      className={isPortraitMirrored(side) ? 'dialogue-portrait dialogue-portrait-mirrored' : 'dialogue-portrait'}
      src={portrait.src}
      alt={`${name}'s portrait`}
      onError={() => setBroken(true)}
    />
  )
}

/** A hero's round portrait, made bigger for the dialogue box. */
const RoundPortrait = ({ adventurer }: { adventurer: Parameters<typeof HeroPortrait>[0]['adventurer'] }) => {
  return (
    <span className="dialogue-round-portrait">
      <HeroPortrait adventurer={adventurer} />
    </span>
  )
}
