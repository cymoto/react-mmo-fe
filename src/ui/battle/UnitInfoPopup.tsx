/**
 * The popup that opens when you pick an adventurer to move: their weapon
 * and armor (with pictures), stats, battle numbers, and the spells and
 * miracles they know.
 *
 * It sits over the side of the board away from the adventurer, so it
 * doesn't hide them. Clicks go straight through it to the tiles underneath
 * (CSS "pointer-events: none"), so it never gets in the way of moving.
 * Only the × button catches clicks, to close it.
 */
import type { UnitInfo, GearLine, InfoLine, SpellLine } from '../../game/battle/unitInfo'
import { gearArt, spellArt } from '../art'

export function UnitInfoPopup({ info, onLeftSide, onClose }: { info: UnitInfo; onLeftSide: boolean; onClose: () => void }) {
  return (
    <aside className={`unit-info ${onLeftSide ? 'unit-info-left' : 'unit-info-right'}`} aria-label={`${info.name}'s gear and stats`}>
      <div className="unit-info-head">
        <h3>{info.name}</h3>
        <span className="adventurer-level">Level {info.level}</span>
        <button type="button" className="unit-info-close" onClick={onClose} aria-label="Close">
          ×
        </button>
      </div>
      <GearRow label="Weapon" item={info.weapon} />
      <GearRow label="Armor" item={info.armor} />
      <LineGrid lines={info.stats} />
      <LineGrid lines={info.battle} />
      <SpellList spells={info.spells} />
    </aside>
  )
}

/** One slot: the item's picture, name and what it does, or "None". */
function GearRow({ label, item }: { label: string; item: GearLine | null }) {
  return (
    <div className="unit-info-row">
      {item ? <img className="gear-art" src={gearArt(item.id)} alt="" /> : <span className="gear-art gear-art-empty" />}
      <div>
        <p className="unit-info-label">{label}</p>
        <p className="unit-info-name">{item ? item.name : 'None'}</p>
        {item && <p className="unit-info-detail">{item.detail}</p>}
      </div>
    </div>
  )
}

/** Labels and values in a small grid, like "Strength 4". */
function LineGrid({ lines }: { lines: InfoLine[] }) {
  return (
    <dl className="unit-info-grid">
      {lines.map((line) => (
        <div key={line.label}>
          <dt>{line.label}</dt>
          <dd>{line.value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** Learned spells and miracles. One they can't cast right now is dimmed, with the reason. */
function SpellList({ spells }: { spells: SpellLine[] }) {
  return (
    <div>
      <p className="unit-info-label">Spells and miracles</p>
      {spells.length === 0 && <p className="unit-info-detail">None learned</p>}
      {spells.map((spell) => (
        <div key={spell.id} className={spell.canCast ? 'unit-info-row' : 'unit-info-row unit-info-off'}>
          <img className="spell-art" src={spellArt(spell.id)} alt="" />
          <div>
            <p className="unit-info-name">
              {spell.name} <span className="unit-info-detail">({spell.school}, {spell.cost})</span>
            </p>
            {spell.note && <p className="unit-info-detail">{spell.note}</p>}
          </div>
        </div>
      ))}
    </div>
  )
}
