/**
 * Pictures of garrison troops for the screens outside battle: one troop
 * standing in its gear (drawn from the same sprite sheets as on the battle
 * grid), and a row of "picture and count" for a group of troops.
 */
import { TROOP_KINDS, type TroopCounts, type TroopKind } from '../../config/troops'
import { TROOP_LOADOUTS } from '../../config/troopStats'
import type { SpriteLayer } from '../../sprites/unitSprites'
import { SpriteFigure } from '../battle/units/SpriteFigure'
import { troopName } from './text/troopWords'

/** The sprite layers for a troop: the body, then its armor, then its weapon (the same stack a hero gets). */
const troopLayers = (kind: TroopKind): SpriteLayer[] => {
  const { armor, weapon } = TROOP_LOADOUTS[kind]
  return [{ kind: 'body' }, { kind: 'armor', id: armor }, { kind: 'weapons', id: weapon }]
}

/** One troop of this kind standing still (the idle row loops). The box's size is set in shared/sprites.css (.troop-picture). */
export const TroopPicture = ({ kind }: { kind: TroopKind }) => {
  return (
    <span className="troop-picture" role="img" aria-label={TROOP_LOADOUTS[kind].name}>
      <SpriteFigure layers={troopLayers(kind)} row="idle" />
    </span>
  )
}

/**
 * A small picture and the count for each kind there is, like [guard] 2 [priest] 1,
 * or `none` (like "No escort") when there are no troops at all.
 */
export const TroopCountIcons = ({ counts, none = 'No troops' }: { counts: TroopCounts; none?: string }) => {
  const kinds = TROOP_KINDS.filter((kind) => counts[kind] > 0)
  if (kinds.length === 0) return <span>{none}</span>
  return (
    <span className="troop-counts">
      {kinds.map((kind) => (
        <span key={kind} className="troop-count" title={`${counts[kind]} ${troopName(kind, counts[kind])}`}>
          <TroopPicture kind={kind} />
          {counts[kind]}
        </span>
      ))}
    </span>
  )
}
