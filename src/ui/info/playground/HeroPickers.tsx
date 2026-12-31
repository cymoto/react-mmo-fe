/**
 * The battle playground's hero pickers: make up a hero, add one of your own
 * hired adventurers, add a unique hero (like Noelani) at a gear level, pick a boss,
 * and the list of heroes picked so far.
 */
import { useState } from 'react'
import { heroesOf, type PlaygroundSetup } from '../../../battle/setup/playground'
import { MAX_HERO_STAT } from '../../../config/battlePlayground'
import type { UniqueHeroId } from '../../../config/uniqueHeroes'
import type { GearId } from '../../../gear/gear'
import type { Adventurer } from '../../../heroes/adventurers'
import { classNames } from '../../shared/classNames'
import { HeroPortrait } from '../../shared/HeroPortrait'
import { NumberRow } from './NumberSteppers'
import { bossChoices } from './playgroundSetup'
import { playgroundUniqueHero, topPlaygroundGearLevel, uniqueHeroChoices } from './uniqueHeroPicks'
import {
  armorChoices,
  defaultHeroDraft,
  heroLabel,
  madeUpHero,
  MAX_PLAYGROUND_HEROES,
  spellChoices,
  weaponChoices,
  withHeroAdded,
  withHeroRemoved,
  withSpellToggled,
  type Choice,
  type HeroDraft,
} from './heroDrafts'

/**
 * "Make a hero": pick a weapon, armor, one stat level for all six stats and any spells
 * or miracles, then Add hero. What's picked here stays in this part of the form
 * (useState) until it's added, so it can make several heroes alike.
 */
export const HeroMaker = ({ setup, onChange }: { setup: PlaygroundSetup; onChange: (setup: PlaygroundSetup) => void }) => {
  const [draft, setDraft] = useState<HeroDraft>(defaultHeroDraft)
  const full = heroesOf(setup).length >= MAX_PLAYGROUND_HEROES
  return (
    <>
      <p className="playground-row">
        <span className="playground-name">Weapon</span>
        <GearSelect label="Weapon" value={draft.weapon} choices={weaponChoices()} onPick={(weapon) => setDraft({ ...draft, weapon })} />
      </p>
      <p className="playground-row">
        <span className="playground-name">Armor</span>
        <GearSelect label="Armor" value={draft.armor} choices={armorChoices()} onPick={(armor) => setDraft({ ...draft, armor })} />
      </p>
      <NumberRow label="Every stat" value={draft.statLevel} max={MAX_HERO_STAT} onSet={(statLevel) => setDraft({ ...draft, statLevel })} />
      <div className="button-row" role="group" aria-label="Spells and miracles">
        {spellChoices().map(({ id, name }) => (
          <button
            key={id}
            type="button"
            className={classNames('small-button', draft.spells.includes(id) && 'small-button-on')}
            aria-pressed={draft.spells.includes(id)}
            onClick={() => setDraft(withSpellToggled(draft, id))}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="button-row">
        <button type="button" className="small-button" data-testid="playground-add-hero" disabled={full} onClick={() => onChange(withHeroAdded(setup, madeUpHero(draft, heroesOf(setup))))}>
          Add hero
        </button>
        <span className="shop-detail">
          {heroesOf(setup).length} of {MAX_PLAYGROUND_HEROES}
        </span>
      </div>
    </>
  )
}

/** A drop-down of gear (a weapon or an armor), with "None" first. An empty value means none. */
const GearSelect = ({ label, value, choices, onPick }: { label: string; value: GearId | null; choices: Choice<GearId>[]; onPick: (id: GearId | null) => void }) => {
  return (
    <select value={value ?? ''} aria-label={label} onChange={(event) => onPick((event.target.value || null) as GearId | null)}>
      <option value="">None</option>
      {choices.map((choice) => (
        <option key={choice.id} value={choice.id}>
          {choice.name}
        </option>
      ))}
    </select>
  )
}

/** A drop-down of your own hired adventurers, and Add: a copy of them fights, at full HP. */
export const HiredHeroAdder = ({ setup, hired, onChange }: { setup: PlaygroundSetup; hired: readonly Adventurer[]; onChange: (setup: PlaygroundSetup) => void }) => {
  const [adding, setAdding] = useState(hired[0]?.id ?? '')
  const chosen = hired.find((adventurer) => adventurer.id === adding)
  const full = heroesOf(setup).length >= MAX_PLAYGROUND_HEROES
  return (
    <div className="button-row">
      <select value={adding} aria-label="Your hero to add" disabled={hired.length === 0} onChange={(event) => setAdding(event.target.value)}>
        {hired.length === 0 && <option value="">No heroes hired yet</option>}
        {hired.map((adventurer) => (
          <option key={adventurer.id} value={adventurer.id}>
            {adventurer.name}
          </option>
        ))}
      </select>
      <button type="button" className="small-button" disabled={!chosen || full} onClick={() => chosen && onChange(withHeroAdded(setup, chosen))}>
        Add your hero
      </button>
    </div>
  )
}

/**
 * A drop-down of unique heroes (like Noelani), a gear level from 1 to their top, and Add: she joins
 * your side with her own stats and kit (Noelani's twin pistols and Dash, Vairess's fists, wings and Fae talents,
 * Penelope's spiked club and Bodyguard),
 * built just like a recruited one (see uniqueHeroPicks.ts).
 * She can be added once; to try another gear level, take her out and add her again.
 */
export const UniqueHeroAdder = ({ setup, onChange }: { setup: PlaygroundSetup; onChange: (setup: PlaygroundSetup) => void }) => {
  const choices = uniqueHeroChoices()
  const [heroId, setHeroId] = useState<UniqueHeroId>(choices[0].id)
  const [gearLevel, setGearLevel] = useState(1)
  const picked = heroesOf(setup)
  const full = picked.length >= MAX_PLAYGROUND_HEROES
  const alreadyIn = picked.some((hero) => hero.id === heroId)
  return (
    <>
      <p className="playground-row">
        <span className="playground-name">Unique hero</span>
        <select value={heroId} aria-label="Unique hero to add" data-testid="playground-unique-hero" onChange={(event) => setHeroId(event.target.value as UniqueHeroId)}>
          {choices.map((choice) => (
            <option key={choice.id} value={choice.id}>
              {choice.name}
            </option>
          ))}
        </select>
      </p>
      <NumberRow label="Gear level" value={gearLevel} max={topPlaygroundGearLevel(heroId)} onSet={setGearLevel} />
      <div className="button-row">
        <button
          type="button"
          className="small-button"
          data-testid="playground-add-unique-hero"
          disabled={full || alreadyIn}
          onClick={() => onChange(withHeroAdded(setup, playgroundUniqueHero(heroId, gearLevel)))}
        >
          Add unique hero
        </button>
      </div>
    </>
  )
}

/** A drop-down of quest villains to fight as a boss, or none. Only the regular battle has a boss, so it's greyed out on the others. */
export const BossPicker = ({ setup, onChange }: { setup: PlaygroundSetup; onChange: (setup: PlaygroundSetup) => void }) => {
  const regular = setup.map === 'quest'
  return (
    <p className="playground-row">
      <span className="playground-name">Boss (regular battle)</span>
      <select value={setup.boss ?? ''} aria-label="Boss" data-testid="playground-boss" disabled={!regular} onChange={(event) => onChange({ ...setup, boss: event.target.value || null })}>
        <option value="">No boss</option>
        {bossChoices().map((villain) => (
          <option key={villain} value={villain}>
            {villain}
          </option>
        ))}
      </select>
    </p>
  )
}

/** The heroes picked so far, in order, each with their portrait. Clicking one (×) takes it out. */
export const PickedHeroes = ({ setup, onChange }: { setup: PlaygroundSetup; onChange: (setup: PlaygroundSetup) => void }) => {
  return (
    <div className="button-row">
      {heroesOf(setup).length === 0 && <span className="shop-detail">No heroes yet.</span>}
      {heroesOf(setup).map((hero, index) => (
        <button key={hero.id} type="button" className="small-button" aria-label={`Remove ${hero.name}`} onClick={() => onChange(withHeroRemoved(setup, index))}>
          <span className="portrait-name">
            <HeroPortrait adventurer={hero} />
            {heroLabel(hero)} ×
          </span>
        </button>
      ))}
    </div>
  )
}
