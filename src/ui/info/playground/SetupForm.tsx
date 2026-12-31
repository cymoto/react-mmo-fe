/**
 * The battle playground's setup form (see BattlePlayground.tsx): the map and Play
 * in a bar across the top, then your side (troops, garrison level, heroes) on the
 * left and the enemies (enemies, boss, challenge rating) on the right.
 * The hero and enemy pickers live in HeroPickers.tsx and EnemyPickers.tsx.
 */
import type { PlaygroundMap, PlaygroundSetup } from '../../../battle/setup/playground'
import { TROOP_KINDS, type TroopKind } from '../../../config/troops'
import type { Adventurer } from '../../../heroes/adventurers'
import { classNames } from '../../shared/classNames'
import { ReasonNote } from '../../shared/ReasonNote'
import { TroopPicture } from '../../shared/TroopPicture'
import { troopName } from '../../shared/text/troopWords'
import { EnemyAdder, PickedEnemies } from './EnemyPickers'
import { BossPicker, HeroMaker, HiredHeroAdder, PickedHeroes, UniqueHeroAdder } from './HeroPickers'
import { NumberRow, Stepper } from './NumberSteppers'
import { MAX_PLAYGROUND_CR, MAX_PLAYGROUND_TROOPS } from '../../../config/battlePlayground'
import { MAX_PLAYGROUND_LEVEL, whyCantPlay, withTroopCount } from './playgroundSetup'

interface SetupFormProps {
  setup: PlaygroundSetup
  /** Your own hired adventurers, to add as heroes. */
  hired: readonly Adventurer[]
  onChange: (setup: PlaygroundSetup) => void
  onPlay: () => void
}

/**
 * The form, laid out to use a wide screen: a bar across the top with what both sides share
 * (the map and Play), then two columns side by side, your side on the left (troops, garrison
 * level, heroes) and the enemies on the right (enemies, boss, challenge rating), like the
 * battle itself, where your units start on the left. On a narrow phone screen the two columns
 * stack, your side first (the CSS is in info.css). Each column ends with what's been picked so
 * far, so however long that list gets, every button above it stays in the same place.
 */
export const SetupForm = ({ setup, hired, onChange, onPlay }: SetupFormProps) => {
  return (
    <article className="story-card playground playground-setup">
      <h3>Battle playground</h3>
      <p>Try out any battle. Nothing here touches your game.</p>
      <SharedBar setup={setup} onChange={onChange} onPlay={onPlay} />
      <div className="playground-sides">
        <YourSide setup={setup} hired={hired} onChange={onChange} />
        <EnemySide setup={setup} onChange={onChange} />
      </div>
    </article>
  )
}

/** The bar across the top, for both sides: the map buttons, and Play (greyed out with why when the setup can't be played). */
const SharedBar = ({ setup, onChange, onPlay }: Omit<SetupFormProps, 'hired'>) => {
  const reason = whyCantPlay(setup)
  return (
    <div className="playground-shared">
      <MapPicker map={setup.map} onPick={(map) => onChange({ ...setup, map })} />
      <div className="button-row">
        <button type="button" className="buy-button" data-testid="playground-play" onClick={onPlay} disabled={reason !== null}>
          Play
        </button>
        <ReasonNote reason={reason} />
      </div>
    </div>
  )
}

/** The left column: your troops, the garrison level, heroes to add (made up, your own, or a unique hero), and the heroes picked so far. */
const YourSide = ({ setup, hired, onChange }: Omit<SetupFormProps, 'onPlay'>) => {
  return (
    <section className="playground-side" aria-label="Your side">
      <h4 className="playground-side-title">Your side</h4>
      <h5>Troops</h5>
      <ul className="playground-list">
        {TROOP_KINDS.map((kind) => (
          <TroopRow key={kind} kind={kind} count={setup.troops[kind]} onSet={(count) => onChange(withTroopCount(setup, kind, count))} />
        ))}
      </ul>
      <NumberRow
        label="Garrison level"
        value={setup.garrisonLevel}
        max={MAX_PLAYGROUND_LEVEL}
        onSet={(level) => onChange({ ...setup, garrisonLevel: level })}
      />
      <h5>Heroes</h5>
      <HeroMaker setup={setup} onChange={onChange} />
      <HiredHeroAdder setup={setup} hired={hired} onChange={onChange} />
      <UniqueHeroAdder setup={setup} onChange={onChange} />
      <h5>Heroes picked</h5>
      <PickedHeroes setup={setup} onChange={onChange} />
    </section>
  )
}

/** The right column: enemies to add, the boss, the enemies' challenge rating, and the enemies picked so far. */
const EnemySide = ({ setup, onChange }: { setup: PlaygroundSetup; onChange: (setup: PlaygroundSetup) => void }) => {
  return (
    <section className="playground-side playground-side-enemy" aria-label="Enemies">
      <h4 className="playground-side-title">Enemies</h4>
      <EnemyAdder setup={setup} onChange={onChange} />
      <BossPicker setup={setup} onChange={onChange} />
      <NumberRow
        label="Enemy challenge rating"
        value={setup.challengeRating}
        max={MAX_PLAYGROUND_CR}
        onSet={(rating) => onChange({ ...setup, challengeRating: rating })}
      />
      <h5>Enemies picked</h5>
      <PickedEnemies setup={setup} onChange={onChange} />
    </section>
  )
}

/** The three maps to pick from. The picked one is highlighted. */
const MapPicker = ({ map, onPick }: { map: PlaygroundMap; onPick: (map: PlaygroundMap) => void }) => {
  const maps: { id: PlaygroundMap; label: string }[] = [
    { id: 'ambush', label: 'Convoy ambush' },
    { id: 'defense', label: 'Village gate' },
    { id: 'quest', label: 'Regular battle' },
  ]
  return (
    <div className="button-row" role="group" aria-label="Map">
      {maps.map(({ id, label }) => (
        <button key={id} type="button" className={classNames('small-button', id === map && 'small-button-on')} data-testid={`playground-map-${id}`} onClick={() => onPick(id)}>
          {label}
        </button>
      ))}
    </div>
  )
}

/** One troop kind: its picture and name, and − / count / + to set how many fight. */
const TroopRow = ({ kind, count, onSet }: { kind: TroopKind; count: number; onSet: (count: number) => void }) => {
  return (
    <li className="playground-row">
      <TroopPicture kind={kind} />
      <span className="playground-name">{troopName(kind, 2)}</span>
      <Stepper value={count} min={0} max={MAX_PLAYGROUND_TROOPS} label={troopName(kind, 2)} onSet={onSet} />
    </li>
  )
}
