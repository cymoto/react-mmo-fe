/**
 * A hero's portrait: a small round picture of their head and shoulders,
 * cut from their armor's picture (so a hero in plate shows a helmet, one in
 * robes shows a hood). A hero with no armor gets a plain face.
 *
 * The cut is done with CSS (see .hero-portrait in index.css): the armor
 * picture is drawn bigger than the circle and lined up so only its top part
 * shows, and the circle hides the rest.
 */
import type { GearId } from '../../gear/gear'
import { gearArt } from '../art/art'

export function HeroPortrait({ armor, name }: { armor: GearId | null; name: string }) {
  return (
    <span className="hero-portrait" role="img" aria-label={`${name}'s portrait`}>
      {armor ? <img src={gearArt(armor)} alt="" /> : <PlainFace />}
    </span>
  )
}

/** A face with brown hair and a teal collar, for a hero with no armor yet. */
function PlainFace() {
  return (
    <svg viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
      <rect x={3} y={2} width={6} height={6} fill="#f1c9a5" />
      <rect x={3} y={2} width={6} height={2} fill="#3b2a1a" />
      <rect x={4} y={5} width={1} height={1} fill="#1b1f2a" />
      <rect x={7} y={5} width={1} height={1} fill="#1b1f2a" />
      <rect x={2} y={9} width={8} height={3} fill="#14b8a6" />
    </svg>
  )
}
