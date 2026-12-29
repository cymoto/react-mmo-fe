/**
 * The battle playground's setup form (see BattlePlayground.tsx): the map,
 * troops, garrison level, heroes, enemies, boss and challenge rating, and Play.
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
import { BossPicker, HeroMaker, HiredHeroAdder, PickedHeroes } from './HeroPickers'
import { NumberRow, Stepper } from './NumberSteppers'
import { MAX_PLAYGROUND_CR, MAX_PLAYGROUND_LEVEL, MAX_PLAYGROUND_TROOPS, whyCantPlay, withTroopCount } from './playgroundSetup'

interface SetupFormProps {
  setup: PlaygroundSetup
  /** Your own hired adventurers, to add as heroes. */
  hired: readonly Adventurer[]
  onChange: (setup: PlaygroundSetup) => void
  onPlay: () => void
}

/**
 * The form: map, troops, garrison level, heroes to add, enemies to add, boss, challenge
 * rating and Play, then the heroes and enemies picked so far. The picked lists are last,
 * so however long they get, every button above them stays in the same place.
 */
export const SetupForm = ({ setup, hired, onChange, onPlay }: SetupFormProps) => {
  const reason = whyCantPlay(setup)
  return (
    <article className="story-card playground">
      <h3>Battle playground</h3>
      <p>Try out any battle. Nothing here touches your game.</p>
      <MapPicker map={setup.map} onPick={(map) => onChange({ ...setup, map })} />
      <h4>Troops</h4>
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
      <h4>Heroes</h4>
      <HeroMaker setup={setup} onChange={onChange} />
      <HiredHeroAdder setup={setup} hired={hired} onChange={onChange} />
      <h4>Enemies</h4>
      <EnemyAdder setup={setup} onChange={onChange} />
      <BossPicker setup={setup} onChange={onChange} />
      <NumberRow
        label="Enemy challenge rating"
        value={setup.challengeRating}
        max={MAX_PLAYGROUND_CR}
        onSet={(rating) => onChange({ ...setup, challengeRating: rating })}
      />
      <div className="button-row">
        <button type="button" className="buy-button" data-testid="playground-play" onClick={onPlay} disabled={reason !== null}>
          Play
        </button>
        <ReasonNote reason={reason} />
      </div>
      <h4>Heroes picked</h4>
      <PickedHeroes setup={setup} onChange={onChange} />
      <h4>Enemies picked</h4>
      <PickedEnemies setup={setup} onChange={onChange} />
    </article>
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
