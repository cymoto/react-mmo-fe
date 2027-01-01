/**
 * The Unique heroes preview's first part: how the picked hero looks. Her standing sprite (used
 * everywhere outside battle) playing every animation row, her battle sprite if she has one
 * (Noelani on her horse), her round portrait, and her dialogue portrait on both sides.
 */
import { useMemo } from 'react'
import { UNIQUE_HEROES, type UniqueHeroId } from '../../../config/uniqueHeroes'
import { rowsOf } from '../../../sprites/spriteSheets'
import { battleLayersOf, uniqueHeroLayers, type SpriteLayer } from '../../../sprites/unitSprites'
import { newUniqueAdventurer } from '../../../uniqueHeroes/uniqueHeroes'
import { SPRITE_LAYOUT } from '../../art/sprites'
import { SpriteFigure } from '../../battle/units/SpriteFigure'
import { HeroPortrait } from '../../shared/HeroPortrait'
import { DialoguePortrait } from '../../uniqueHeroes/DialoguePortrait'
import { uniqueHeroPortraitSrc } from '../../uniqueHeroes/speakers'

/** Her standing sprite and battle sprite in every row, her round portrait, and her dialogue portrait on both sides. */
export const UniqueHeroLooks = ({ heroId }: { heroId: UniqueHeroId }) => {
  const hero = UNIQUE_HEROES[heroId]
  // useMemo makes the sample adventurer once per hero, not on every redraw.
  const adventurer = useMemo(() => newUniqueAdventurer(heroId), [heroId])
  const portrait = { kind: 'picture', src: uniqueHeroPortraitSrc(heroId), hero: adventurer } as const
  const battleSheetId = hero.battleSheet?.id
  return (
    <>
      <h3 className="section-title">{hero.name}</h3>
      <p className="shop-detail">{hero.looks}</p>
      <SpriteRows title={battleSheetId ? 'Standing sprite (everywhere outside battle)' : 'Battle sprite'} layers={uniqueHeroLayers(heroId)} rows={SPRITE_LAYOUT.heroRows} />
      {battleSheetId && <SpriteRows title="Battle sprite (the board and fight cards)" layers={battleLayersOf(hero.battleSheet, heroId)} rows={rowsOf(SPRITE_LAYOUT, 'unique', battleSheetId)} />}
      <div className="shop-card anim-card">
        <h4>Portraits</h4>
        <div className="unique-preview-portraits">
          <figure className="anim-cell">
            <span className="dialogue-round-portrait">
              <HeroPortrait adventurer={adventurer} />
            </span>
            <figcaption>round portrait</figcaption>
          </figure>
          <figure className="anim-cell">
            <DialoguePortrait portrait={portrait} name={hero.name} side="left" />
            <figcaption>dialogue, on the left</figcaption>
          </figure>
          <figure className="anim-cell">
            <DialoguePortrait portrait={portrait} name={hero.name} side="right" />
            <figcaption>dialogue, on the right (mirrored)</figcaption>
          </figure>
        </div>
      </div>
    </>
  )
}

/** One card: a sprite playing each of these rows, each labelled with the row's name (squeezed to fit its cell). */
const SpriteRows = ({ title, layers, rows }: { title: string; layers: SpriteLayer[]; rows: string[] }) => {
  return (
    <div className="shop-card anim-card">
      <h4>{title}</h4>
      <div className="anim-rows">
        {rows.map((row) => (
          <figure key={row} className="anim-cell">
            <div className="anim-figure">
              <SpriteFigure layers={layers} row={row} fit />
            </div>
            <figcaption>{row}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  )
}
