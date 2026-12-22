/**
 * Pictures for units on the grid.
 *
 * - An adventurer wearing armor is drawn as that armor's picture (the same
 *   one the Armory shows), with their weapon's picture beside them.
 * - An adventurer with no armor gets a little SVG figure in their party colour.
 * - An enemy is drawn as its own picture (scripts/draw-enemy-art.mjs), with
 *   its weapon beside it, unless it's a monster with none.
 *
 * shapeRendering="crispEdges" keeps the squares sharp instead of blurry.
 */
import type { BattleUnit } from '../../game/battle/units'
import type { EquippedGear } from '../../game/gear'
import { enemyArt, enemyWeaponArt, gearArt } from '../art'

/** One colour per party slot, so each adventurer is easy to tell apart. */
const PARTY_COLORS = ['#14b8a6', '#f5c542', '#c084fc', '#60a5fa']

export function UnitSprite({ unit, partyIndex, gear = null }: { unit: BattleUnit; partyIndex: number; gear?: EquippedGear | null }) {
  if (unit.side === 'party' && gear?.armor) return <GearFigure gear={gear} />
  if (unit.side === 'party') return <Hero color={PARTY_COLORS[partyIndex % PARTY_COLORS.length]} />
  return <EnemyFigure kind={unit.kind} />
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

/**
 * An enemy's 36 x 36 picture, with its weapon beside it on the left (the side
 * facing the party), turned round to point that way. Monsters have no weapon.
 */
function EnemyFigure({ kind }: { kind: string }) {
  const weapon = enemyWeaponArt(kind)
  return (
    <div className="gear-figure enemy-figure">
      <img className="gear-figure-armor" src={enemyArt(kind)} alt="" />
      {weapon && <img className="gear-figure-weapon enemy-weapon" src={weapon} alt="" />}
    </div>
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
