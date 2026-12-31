/**
 * The Animations page under the Info tab: every sprite animation in the
 * game, playing on a loop, grouped (body, hero bodies, hair, armor, hero
 * armor, weapons, enemies, effects)
 * and labeled. Hand-drawn custom sheets show here instead of the
 * placeholders, the same as in battles, so it's a handy place to check one.
 *
 * What's on the page comes from src/sprites/animationCatalog.ts; this file
 * only draws it.
 */
import { useRef, type CSSProperties } from 'react'
import { animationGroups, type AnimationGroup, type EffectAnimation, type FigureAnimation, type NameLookup } from '../../sprites/animationCatalog'
import { ENEMIES } from '../../config/enemies'
import { gearInfo, isGearId } from '../../gear/gear'
import { SpriteFigure } from '../battle/units/SpriteFigure'
import { useHammerSmash } from '../battle/fightCard/useHammerSmash'
import { SMASH_PREVIEW_REST_MS } from '../../config/hammerSmash'
import { capitalize } from '../shared/text/capitalize'
import { SPRITE_LAYOUT, effectSheetUrl } from '../art/sprites'

/** How long one loop of an effect takes, in milliseconds (slower than in a fight so it's easy to watch). */
const EFFECT_LOOP_MS = 600
/** How many screen pixels one effect pixel takes, so small 16-pixel shots are big enough to see. */
const EFFECT_SCALE = 3

export const AnimationsPage = () => {
  const groups = animationGroups(SPRITE_LAYOUT, NAMES)
  return (
    <>
      {/* Links that jump down the page to each group. */}
      <nav className="button-row info-jumps" aria-label="Animation groups">
        {groups.map((group) => (
          <a key={group.id} className="small-button" href={`#anim-${group.id}`}>
            {group.title}
          </a>
        ))}
      </nav>
      {groups.map((group) => (
        <AnimationGroupList key={group.id} group={group} />
      ))}
    </>
  )
}

/** One group: its heading and a card per animation. */
const AnimationGroupList = ({ group }: { group: AnimationGroup }) => {
  return (
    <>
      <h3 className="section-title" id={`anim-${group.id}`}>
        {group.title}
      </h3>
      <ul className="anim-list">
        {group.entries.map((entry) =>
          entry.type === 'figure' ? <FigureCard key={entry.key} entry={entry} /> : <EffectCard key={entry.key} entry={entry} />,
        )}
      </ul>
    </>
  )
}

/** A character: one looping figure for each of its rows, each labeled with the row's name. */
const FigureCard = ({ entry }: { entry: FigureAnimation }) => {
  return (
    <li className="shop-card anim-card">
      <h4>{entry.label}</h4>
      <div className="anim-rows">
        {entry.rows.map((row) => (
          <figure key={row} className="anim-cell">
            <div className="anim-figure">
              {/* fit: a bigger battle sheet (Noelani on her horse) is squeezed into its cell, not spilling over the next. */}
              <SpriteFigure layers={entry.layers} row={row} fit />
            </div>
            <figcaption>{row}</figcaption>
          </figure>
        ))}
        {entry.smash && <SmashCell entry={entry} />}
      </div>
    </li>
  )
}

/**
 * The great hammer's whole smash the way a fight card plays it (see
 * useHammerSmash.ts): leaning back, the held beat at the top, the slam and
 * the shake, over and over with a pause between.
 */
const SmashCell = ({ entry }: { entry: FigureAnimation }) => {
  // A ref is a box React fills with the real page element once it's drawn, so the smash can animate it.
  const stage = useRef<HTMLDivElement>(null)
  useHammerSmash(stage, { active: true, time: 1, fighterSelector: '.anim-smash-fighter', repeatAfterMs: SMASH_PREVIEW_REST_MS })
  return (
    <figure className="anim-cell">
      <div ref={stage} className="anim-figure">
        <div className="anim-smash-fighter fighter-smash">
          <SpriteFigure layers={entry.layers} row="swing" once />
        </div>
      </div>
      <figcaption>smash (in a fight)</figcaption>
    </figure>
  )
}

/** An effect: its one row of frames, looping. */
const EffectCard = ({ entry }: { entry: EffectAnimation }) => {
  return (
    <li className="shop-card anim-card">
      <h4>{entry.label}</h4>
      <figure className="anim-cell">
        <div className="anim-effect" style={effectStyle(entry)} aria-hidden="true" />
        <figcaption>
          {entry.effect.frames} frames, {entry.effect.size} px
        </figcaption>
      </figure>
    </li>
  )
}

/**
 * The effect's sheet, sized so the box shows one frame, sliding sideways in
 * as many jumps (steps) as the sheet has frames. Uses the same sprite-frames
 * keyframes as the characters (sprite-frames in shared/sprites.css).
 */
const effectStyle = (entry: EffectAnimation): CSSProperties => {
  const { frames, size } = entry.effect
  return {
    width: size * EFFECT_SCALE,
    height: size * EFFECT_SCALE,
    backgroundImage: `url('${effectSheetUrl(entry.effect.id)}')`,
    backgroundSize: `${frames * 100}% 100%`,
    animationDuration: `${EFFECT_LOOP_MS}ms`,
    animationTimingFunction: `steps(${frames}, jump-none)`,
  }
}

/** "crossbow-bolt" or "bone_priest" -> "Crossbow bolt" / "Bone priest". */
const readable = (id: string): string => {
  return capitalize(id.replace(/[-_]/g, ' '))
}

/** Names people read, from the game's config (falling back to the id with dashes as spaces). */
const NAMES: NameLookup = {
  gear: (id) => (isGearId(id) ? gearInfo(id).name : readable(id)),
  enemy: (id) => ENEMIES[id]?.name ?? readable(id),
  effect: readable,
}
