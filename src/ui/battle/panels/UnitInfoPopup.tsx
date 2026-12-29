/**
 * A unit's info panel, beside the board: your picked adventurer's on the
 * left, a clicked enemy's on the right. It shows their weapon and armor
 * (with pictures), stats, battle numbers, and the spells and miracles they
 * know. Enemies have no gear or stats, so those parts are left out for them.
 */
import type { UnitInfo, GearLine, InfoLine, SpellLine } from '../../../battle/descriptions/unitInfo'
import { spellArt } from '../../art/art'
import { GearPicture } from '../../shared/GearPicture'
import type { SpriteLayer } from '../../../sprites/unitSprites'
import { SpritePortrait } from '../../shared/HeroPortrait'

/**
 * `portrait` is the sprite layers to cut the round portrait from (a hero's face and hair, or a
 * troop's helmet; see unitPortraitLayers). Left out for enemies, which get no portrait.
 */
export const UnitInfoPopup = ({ info, portrait, enemy = false, onClose }: { info: UnitInfo; portrait?: SpriteLayer[]; enemy?: boolean; onClose: () => void }) => {
  return (
    <aside className={enemy ? 'unit-info unit-info-enemy' : 'unit-info'} aria-label={`${info.name}'s info`}>
      <div className="unit-info-head">
        {portrait && <SpritePortrait layers={portrait} name={info.name} />}
        <h3>{info.name}</h3>
        {info.level !== null && <span className="adventurer-level">Level {info.level}</span>}
        <button type="button" className="unit-info-close" onClick={onClose} aria-label="Close">
          ×
        </button>
      </div>
      {!enemy && <GearRow label="Weapon" item={info.weapon} />}
      {!enemy && <GearRow label="Armor" item={info.armor} />}
      {info.stats.length > 0 && <LineGrid lines={info.stats} />}
      <LineGrid lines={info.battle} />
      {info.ability && <p className="unit-info-detail unit-info-ability">{info.ability}</p>}
      {(!enemy || info.spells.length > 0) && <SpellList spells={info.spells} />}
    </aside>
  )
}

/** One slot: the item's picture, name and what it does, or "None". */
const GearRow = ({ label, item }: { label: string; item: GearLine | null }) => {
  return (
    <div className="unit-info-row">
      {item ? <GearPicture id={item.id} /> : <span className="gear-art gear-art-empty" />}
      <div>
        <p className="unit-info-label">{label}</p>
        <p className="unit-info-name">{item ? item.name : 'None'}</p>
        {item && <p className="unit-info-detail">{item.detail}</p>}
      </div>
    </div>
  )
}

/** Labels and values in a small grid, like "Strength 4". */
const LineGrid = ({ lines }: { lines: InfoLine[] }) => {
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
const SpellList = ({ spells }: { spells: SpellLine[] }) => {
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
