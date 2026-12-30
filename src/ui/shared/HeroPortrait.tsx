/**
 * A hero's portrait: a small round picture of their head and shoulders, cut
 * from their own sprite (the same body, armor and hair they have in battle,
 * standing still in the first idle frame, with no weapon in the way). Armor
 * never covers the face (n: "I wanna see their face + hair at all times"),
 * so every portrait shows the hero's face and hair.
 *
 * How the cut works: the sprite is drawn much bigger than the circle and slid
 * left and up so only the square around the head shows; the circle (CSS
 * overflow: hidden and a round border, see .hero-portrait in shared/sprites.css) hides
 * the rest. The size and slide come from src/sprites/heroPortrait.ts.
 *
 * HeroPortrait is for an adventurer (the inn, the barracks, the quest screens).
 * SpritePortrait cuts the same circle from any layers, for the battle popup,
 * which also shows garrison troops (in their helmets and hoods).
 */
import type { CSSProperties } from 'react'
import type { Adventurer } from '../../heroes/adventurers'
import { portraitCrop } from '../../sprites/heroPortrait'
import { adventurerPortraitLayers, type MaybeUniqueHero, type SpriteLayer } from '../../sprites/unitSprites'
import { SPRITE_LAYOUT } from '../art/sprites'
import { SpriteFigure } from '../battle/units/SpriteFigure'

/** An adventurer's portrait: their look and the armor they wear now (a unique hero's is cut from her own sheet). */
export const HeroPortrait = ({ adventurer }: { adventurer: Pick<Adventurer, 'look' | 'gear' | 'name'> & MaybeUniqueHero }) => {
  return <SpritePortrait layers={adventurerPortraitLayers(adventurer)} name={adventurer.name} />
}

/** A round portrait cut from these sprite layers (bottom first), standing still on the first idle frame. */
export const SpritePortrait = ({ layers, name }: { layers: SpriteLayer[]; name: string }) => {
  return (
    <span className="hero-portrait" role="img" aria-label={`${name}'s portrait`}>
      <span className="hero-portrait-sprite" style={CROP_STYLE}>
        <SpriteFigure layers={layers} row="idle" />
      </span>
    </span>
  )
}

/** The size and slide from portraitCrop, as CSS percentages of the circle. */
const cropStyle = (): CSSProperties => {
  const crop = portraitCrop(SPRITE_LAYOUT)
  return { width: `${crop.sizePercent}%`, left: `${crop.leftPercent}%`, top: `${crop.topPercent}%` }
}

/** Where the sprite sits inside the circle. It's the same for every hero, so it's worked out once. */
const CROP_STYLE: CSSProperties = cropStyle()
