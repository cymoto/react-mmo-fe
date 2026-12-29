/**
 * The character maker: the first thing a new game shows. You pick your hero's
 * name, look and stats, then press Start. Your hero goes on every quest
 * (see heroes/playerCharacter.ts for the rules).
 *
 * Everything here is screen state (useState) until Start sends the
 * createCharacter action; after that the game state has a playerHeroId and
 * App.tsx shows the normal tabs instead of this screen.
 */
import { useState, type FormEvent } from 'react'
import { LOCAL_PLAYER } from '../../core/actions'
import { HAIR_COLOR_IDS, HAIR_COLORS, HAIR_STYLES, HERO_GENDERS, SKIN_TONE_IDS, SKIN_TONES, hairStylesFor, type HeroGender } from '../../config/heroLooks'
import { PLAYER_NAME_MAX_LENGTH, PLAYER_STAT_POINTS, PLAYER_STAT_START, pointsLeft } from '../../heroes/playerCharacter'
import type { HeroLook } from '../../heroes/heroLook'
import { STAT_INFO, STAT_NAMES, type StatName, type Stats } from '../../heroes/stats'
import { heroLayers } from '../../sprites/unitSprites'
import { SpriteFigure } from '../battle/units/SpriteFigure'
import { classNames } from '../shared/classNames'
import type { Game } from '../useGame'
import { canLower, canRaise, isReadyToStart, lowered, newDraft, raised, withGender, type CharacterDraft } from './characterDraft'

/** What the gender buttons say. */
const GENDER_NAMES: Record<HeroGender, string> = { male: 'Man', female: 'Woman' }

export const CharacterMakerScreen = ({ game }: { game: Game }) => {
  // The answers so far. useState keeps them between redraws; nothing is saved until Start.
  const [draft, setDraft] = useState<CharacterDraft>(newDraft)
  const setLook = (look: HeroLook) => setDraft({ ...draft, look })
  const setStats = (stats: Stats) => setDraft({ ...draft, stats })

  const start = (event: FormEvent) => {
    // Stop the browser reloading the page, which is what a form does by default.
    event.preventDefault()
    game.send({ type: 'createCharacter', name: draft.name, look: draft.look, stats: draft.stats, player: LOCAL_PLAYER })
  }

  return (
    <section className="panel" aria-labelledby="maker-title" data-testid="character-maker">
      <h2 id="maker-title">Make your hero</h2>
      <p className="shop-detail">This is you. You go on every quest, on top of the party you pick. If you fall, the quest fails.</p>
      <form className="character-maker" onSubmit={start}>
        <div className="character-maker-preview">
          {/* Your hero standing still, in plain clothes: no armor, no weapon yet. */}
          <SpriteFigure layers={heroLayers(draft.look, null, null)} row="idle" />
        </div>
        <div className="character-maker-choices">
          <NameBox name={draft.name} onChange={(name) => setDraft({ ...draft, name })} />
          <LookChoices look={draft.look} onChange={setLook} />
          <StatSpender stats={draft.stats} onChange={setStats} />
          <button type="submit" className="buy-button" data-testid="character-start" disabled={!isReadyToStart(draft)}>
            Start
          </button>
        </div>
      </form>
    </section>
  )
}

/** The name box. It takes as many letters as the rules keep (they trim it too). */
const NameBox = ({ name, onChange }: { name: string; onChange: (name: string) => void }) => {
  return (
    <label className="name-kingdom">
      Name: <input data-testid="character-name" value={name} maxLength={PLAYER_NAME_MAX_LENGTH} onChange={(event) => onChange(event.target.value)} />
    </label>
  )
}

/** Gender, skin tone, hair style (only that gender's) and hair color, each a row of buttons. */
const LookChoices = ({ look, onChange }: { look: HeroLook; onChange: (look: HeroLook) => void }) => {
  return (
    <>
      <Choices label="Gender" options={HERO_GENDERS} current={look.gender} nameOf={(id) => GENDER_NAMES[id]} onPick={(gender) => onChange(withGender(look, gender))} />
      <Choices label="Skin tone" options={SKIN_TONE_IDS} current={look.skin} nameOf={(id) => SKIN_TONES[id].name} onPick={(skin) => onChange({ ...look, skin })} />
      <Choices label="Hair style" options={hairStylesFor(look.gender)} current={look.hair} nameOf={(id) => HAIR_STYLES[id].name} onPick={(hair) => onChange({ ...look, hair })} />
      <Choices label="Hair color" options={HAIR_COLOR_IDS} current={look.hairColor} nameOf={(id) => HAIR_COLORS[id].name} onPick={(hairColor) => onChange({ ...look, hairColor })} />
    </>
  )
}

/** A labelled row of buttons to pick one option; the picked one is lit teal. */
const Choices = <T extends string>({ label, options, current, nameOf, onPick }: { label: string; options: readonly T[]; current: T; nameOf: (id: T) => string; onPick: (id: T) => void }) => {
  return (
    <div className="character-maker-row">
      <span className="character-maker-label">{label}</span>
      <div className="button-row" role="group" aria-label={label}>
        {options.map((id) => (
          <button
            key={id}
            type="button"
            className={classNames('small-button', id === current && 'small-button-on')}
            aria-pressed={id === current}
            // A name for the smoke tests (see smoke/README.md), like "look-Hair color-black".
            data-testid={`look-${label}-${id}`}
            onClick={() => onPick(id)}
          >
            {nameOf(id)}
          </button>
        ))}
      </div>
    </div>
  )
}

/** The six stats, each with − and + buttons, and how many points are left to spend. */
const StatSpender = ({ stats, onChange }: { stats: Stats; onChange: (stats: Stats) => void }) => {
  return (
    <div className="character-maker-stats">
      <p className="adventurer-points">
        Points left: <span data-testid="points-left">{pointsLeft(stats)}</span> (every stat starts at {PLAYER_STAT_START}; spend all {PLAYER_STAT_POINTS})
      </p>
      {STAT_NAMES.map((stat) => (
        <StatLine key={stat} stat={stat} stats={stats} onChange={onChange} />
      ))}
    </div>
  )
}

/** One stat: its name, what it does, − its value +. */
const StatLine = ({ stat, stats, onChange }: { stat: StatName; stats: Stats; onChange: (stats: Stats) => void }) => {
  const info = STAT_INFO[stat]
  return (
    <div className="character-maker-stat">
      <span title={info.does}>
        {info.label} <span className="shop-detail">({info.does})</span>
      </span>
      <button type="button" className="small-button" aria-label={`Lower ${info.label}`} data-testid={`lower-${stat}`} disabled={!canLower(stats, stat)} onClick={() => onChange(lowered(stats, stat))}>
        −
      </button>
      <strong>{stats[stat]}</strong>
      <button type="button" className="small-button" aria-label={`Raise ${info.label}`} data-testid={`raise-${stat}`} disabled={!canRaise(stats)} onClick={() => onChange(raised(stats, stat))}>
        +
      </button>
    </div>
  )
}
