/**
 * The Info tab's Hero looks page: every face, hair style and hair color a hero can roll at the inn.
 * Pick a gender, then a skin tone, and the grid shows each hair style (one row) in every
 * color (one column), as the whole hero standing in plain clothes (no armor or weapon).
 * The grid comes from heroLookGrid (src/info/heroLookGrid.ts), which reads the config,
 * so new styles and colors show up here by themselves.
 */
import { useState } from 'react'
import { HERO_GENDERS, SKIN_TONE_IDS, SKIN_TONES, type HeroGender, type SkinTone } from '../../config/heroLooks'
import { heroLookGrid, type HeroLookRow } from '../../info/heroLookGrid'
import { heroLayers } from '../../sprites/unitSprites'
import { SpriteFigure } from '../battle/units/SpriteFigure'
import { classNames } from '../shared/classNames'

/** What the gender buttons say. */
const GENDER_NAMES: Record<HeroGender, string> = { male: 'Men', female: 'Women' }

export const HeroLooksPage = () => {
  // The picked gender and skin tone. useState keeps them while the page is open.
  const [gender, setGender] = useState<HeroGender>('male')
  const [skin, setSkin] = useState<SkinTone>('pale')
  return (
    <div className="hero-looks">
      <Choices label="Gender" options={HERO_GENDERS} current={gender} nameOf={(id) => GENDER_NAMES[id]} onPick={setGender} />
      <Choices label="Skin tone" options={SKIN_TONE_IDS} current={skin} nameOf={(id) => SKIN_TONES[id].name} onPick={setSkin} />
      <LookGrid rows={heroLookGrid(gender, skin)} />
    </div>
  )
}

/** A row of sub-tabs to pick one option (the lighter sub-tab look, info-subtabs in info.css); the picked one is underlined in teal. */
const Choices = <T extends string>({ label, options, current, nameOf, onPick }: { label: string; options: readonly T[]; current: T; nameOf: (id: T) => string; onPick: (id: T) => void }) => {
  return (
    <div className="info-subtabs" role="group" aria-label={label}>
      {options.map((id) => (
        <button key={id} type="button" className={classNames('info-subtab', id === current && 'info-subtab-on')} aria-pressed={id === current} onClick={() => onPick(id)}>
          {nameOf(id)}
        </button>
      ))}
    </div>
  )
}

/** The grid: a heading row of hair colors, then one row per hair style. */
const LookGrid = ({ rows }: { rows: HeroLookRow[] }) => {
  return (
    <table className="hero-looks-grid">
      <thead>
        <tr>
          <th scope="col">Hair</th>
          {rows[0]?.cells.map((cell) => <th key={cell.color} scope="col">{cell.name}</th>)}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.style}>
            <th scope="row">{row.name}</th>
            {row.cells.map((cell) => (
              <td key={cell.color} title={`${row.name}, ${cell.name}`}>
                {/* The hero standing still, in plain clothes: no armor, no weapon. */}
                <div className="hero-looks-figure"><SpriteFigure layers={heroLayers(cell.look, null, null)} row="idle" /></div>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
