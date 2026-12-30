/**
 * One card of the Info tab's encyclopedia: an entry's picture, name, and a
 * line for each fact about it. Used by every section, grouped or not.
 */
import { useState } from 'react'
import { bossUnit, enemyUnit } from '../../battle/enemies/enemyUnits'
import type { BattleUnit } from '../../battle/units'
import type { SpellId } from '../../battle/magic/spells'
import { troopEntryId, type InfoEntry, type InfoSection } from '../../info/encyclopedia'
import type { GearId } from '../../gear/gear'
import { TROOP_KINDS } from '../../config/troops'
import { shipKindOfEntry } from '../../info/shipEntries'
import { eventArt, spellArt } from '../art/art'
import { GearPicture } from '../shared/GearPicture'
import { UnitSprite } from '../battle/units/UnitSprite'
import { TroopPicture } from '../shared/TroopPicture'
import { shipKindArt } from '../naval/board/navalArt'
import { PicturePopup } from './PicturePopup'

/** Where every picture is drawn from: the top-left tile (any tile works, the figure is drawn on its own). */
const PICTURE_TILE = { x: 0, y: 0 }

/** One entry: its picture, name, and a line for each fact about it. */
export const InfoCard = ({ entry, art }: { entry: InfoEntry; art: InfoSection['art'] }) => {
  return (
    <li className="shop-card info-card">
      <div className="item-details">
        <EntryPicture entry={entry} art={art} />
        <div>
          <h3>{entry.name}</h3>
          {/* Keyed by place, since two versions of a quest scene can share a line. */}
          {entry.facts.map((fact, index) => (
            <p key={index} className="shop-detail">
              {fact}
            </p>
          ))}
        </div>
      </div>
    </li>
  )
}

/** The entry's picture: the item or spell art, a troop or enemy as it looks on the grid, a boss, or an event's scene. */
const EntryPicture = ({ entry, art }: { entry: InfoEntry; art: InfoSection['art'] }) => {
  switch (art) {
    case 'gear':
      return <GearPicture id={entry.id as GearId} className="gear-art item-art" />
    case 'spell':
      return <img className="spell-art item-art" src={spellArt(entry.id as SpellId)} alt="" />
    case 'troop':
      return <TroopEntryPicture id={entry.id} />
    case 'ship':
      return <ShipEntryPicture id={entry.id} />
    case 'enemy':
      return <FigurePicture unit={enemyUnit(entry.id, entry.id, PICTURE_TILE)} />
    case 'boss':
      // A boss entry's id is its villain's name. bossUnit draws it the way the battle does
      // (its own picture, like Naeruhn's dragon, or the shared skeleton lord). One adventurer, no HP change.
      return <FigurePicture unit={bossUnit(entry.id, 1, 0, PICTURE_TILE)} />
    case 'event':
      return entry.picture ? <EventPicture entry={entry} picture={entry.picture} /> : null
    case 'none':
      return null
  }
}

/** A quest event's scene, small; clicking it opens it big in a popup (see PicturePopup.tsx). */
const EventPicture = ({ entry, picture }: { entry: InfoEntry; picture: string }) => {
  // Whether the big popup is open. useState keeps it between redraws of this card.
  const [open, setOpen] = useState(false)
  const src = eventArt(picture)
  return (
    <>
      <button
        type="button"
        className="info-event-button"
        aria-label={`See ${entry.name} big`}
        data-testid={`info-event-picture-${entry.id}`}
        onClick={() => setOpen(true)}
      >
        <img className="item-art info-event-art" src={src} alt="" />
      </button>
      {open && <PicturePopup src={src} name={entry.name} onClose={() => setOpen(false)} />}
    </>
  )
}

/** A unit's figure as it stands on the grid. */
const FigurePicture = ({ unit }: { unit: BattleUnit }) => {
  return (
    <div className="item-art info-enemy">
      <UnitSprite unit={unit} partyIndex={0} />
    </div>
  )
}

/** A ship kind's side-on picture sailing right (player ships face the pirates that way), or the wall cannon's. */
const ShipEntryPicture = ({ id }: { id: string }) => {
  const kind = shipKindOfEntry(id)
  return <img className="item-art info-ship-art" src={shipKindArt(kind ?? 'wall-cannon')} alt="" />
}

/** A garrison troop standing in its gear, found from its entry's id (like "troop-guard"). */
const TroopEntryPicture = ({ id }: { id: string }) => {
  const kind = TROOP_KINDS.find((each) => troopEntryId(each) === id)
  return kind ? <TroopPicture kind={kind} /> : null
}
