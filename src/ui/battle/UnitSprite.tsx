/**
 * Pictures for units on the grid.
 *
 * - An adventurer wearing armor is drawn as that armor's picture (the same
 *   one the Armory shows), with their weapon's picture beside them.
 * - An adventurer with no armor, and every enemy, gets a little SVG figure
 *   (a placeholder until n's own pixel art comes in).
 *
 * shapeRendering="crispEdges" keeps the squares sharp instead of blurry.
 */
import type { BattleUnit } from '../../game/battle/units'
import type { EquippedGear } from '../../game/gear'
import { gearArt } from '../art'

/** One colour per party slot, so each adventurer is easy to tell apart. */
const PARTY_COLORS = ['#14b8a6', '#f5c542', '#c084fc', '#60a5fa']

/** Body colours for enemy kinds. Anything not listed is bone white. */
const ENEMY_COLORS: Record<string, string> = {
  club_troll: '#6b8f4e',
  rock_troll: '#8a8f99',
  ice_wizard: '#7dd3fc',
  necromancer: '#7c3aed',
  wraith: '#a5b4fc',
  bog_slime: '#65a30d',
  grave_worm: '#b45309',
  powder_keg: '#b91c1c',
  skeleton_rifleman: '#d6c38f',
  bone_priest: '#fde68a',
  armored_skeleton: '#9ca3af',
  boss: '#e11d48',
}

export function UnitSprite({ unit, partyIndex, gear = null }: { unit: BattleUnit; partyIndex: number; gear?: EquippedGear | null }) {
  if (unit.side === 'party' && gear?.armor) return <GearFigure gear={gear} />
  if (unit.side === 'party') return <Hero color={PARTY_COLORS[partyIndex % PARTY_COLORS.length]} />
  return <Monster color={ENEMY_COLORS[unit.kind] ?? '#f4f1e6'} crowned={unit.kind === 'boss'} />
}

/** A small hero: face, hair, a coloured tunic and legs. */
function Hero({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
      <rect x={4} y={1} width={4} height={4} fill="#f1c9a5" />
      <rect x={4} y={1} width={4} height={1} fill="#3b2a1a" />
      <rect x={3} y={5} width={6} height={4} fill={color} />
      <rect x={4} y={9} width={1} height={2} fill="#2b2b3b" />
      <rect x={7} y={9} width={1} height={2} fill="#2b2b3b" />
    </svg>
  )
}

/** A skull-faced monster in the enemy's colour. The boss wears a gold crown. */
function Monster({ color, crowned }: { color: string; crowned: boolean }) {
  return (
    <svg viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
      {crowned && <rect x={3} y={0} width={6} height={1} fill="#f5c542" />}
      <rect x={3} y={1} width={6} height={5} fill={color} />
      <rect x={4} y={3} width={1} height={1} fill="#1b1b2b" />
      <rect x={7} y={3} width={1} height={1} fill="#1b1b2b" />
      <rect x={2} y={6} width={8} height={3} fill={color} />
      <rect x={3} y={9} width={2} height={2} fill={color} />
      <rect x={7} y={9} width={2} height={2} fill={color} />
    </svg>
  )
}

/** The armor's picture as the adventurer, with the weapon's picture in front of them at the bottom right. */
function GearFigure({ gear }: { gear: EquippedGear }) {
  return (
    <div className="gear-figure">
      <img className="gear-figure-armor" src={gearArt(gear.armor!)} alt="" />
      {gear.weapon && <img className="gear-figure-weapon" src={gearArt(gear.weapon)} alt="" />}
    </div>
  )
}
