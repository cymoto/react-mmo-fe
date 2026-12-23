/**
 * The Info tab's battle playground: try out the garrison battles without
 * risking anything. Pick the map (ambushed convoy or village gate), how many
 * of each troop, which enemies, the garrison level and the enemies'
 * challenge rating, then press Play.
 *
 * The battle runs on the same rules and battle screen as a real fight, but
 * it lives only in this screen's state (useState), never in the saved game:
 * each command the battle screen sends is run here, on the playground's own
 * battle (see battle/playground.ts and core/battleCommands.ts).
 */
import { useState } from 'react'
import { createPlaygroundBattle, runPlaygroundCommand, type Playground, type PlaygroundMap, type PlaygroundSetup } from '../battle/playground'
import { TROOP_KINDS, type TroopKind } from '../config/troops'
import type { Action } from '../core/actions'
import { battleCommandOf } from '../core/battleCommands'
import { BattleView } from './battle/BattleView'
import { classNames } from './classNames'
import {
  clampWhole,
  defaultPlaygroundSetup,
  enemyChoices,
  enemyName,
  MAX_PLAYGROUND_CR,
  MAX_PLAYGROUND_ENEMIES,
  MAX_PLAYGROUND_LEVEL,
  MAX_PLAYGROUND_TROOPS,
  playgroundResultLine,
  whyCantPlay,
  withEnemyAdded,
  withEnemyRemoved,
  withTroopCount,
} from './playgroundSetup'
import { ReasonNote } from './ReasonNote'
import { TroopPicture } from './TroopPicture'
import { troopName } from './troopWords'
import type { Game } from './useGame'

/** A fresh seed for the dice, so each Play is a different battle. (Screens may use Math.random; the rules never do.) */
function newSeed(): number {
  return Math.floor(Math.random() * 2 ** 31)
}

export function BattlePlayground({ game }: { game: Game }) {
  // What's picked in the form, and the battle once Play is pressed (null while setting up).
  const [setup, setSetup] = useState<PlaygroundSetup>(defaultPlaygroundSetup)
  const [playground, setPlayground] = useState<Playground | null>(null)
  // Bumped on every Play, so the battle screen starts fresh each time (React remakes a component whose key changes).
  const [round, setRound] = useState(0)

  const play = () => {
    setPlayground(createPlaygroundBattle(setup, newSeed()))
    setRound((count) => count + 1)
  }

  if (!playground) return <SetupForm setup={setup} onChange={setSetup} onPlay={play} />
  return <PlaygroundBattle key={round} game={game} playground={playground} onChange={setPlayground} onPlayAgain={play} onBack={() => setPlayground(null)} />
}

// ---------------------------------------------------------------------------
// The battle
// ---------------------------------------------------------------------------

interface PlaygroundBattleProps {
  game: Game
  playground: Playground
  onChange: (update: (playground: Playground | null) => Playground | null) => void
  onPlayAgain: () => void
  onBack: () => void
}

/**
 * The battle screen on the playground's battle. It's handed a copy of the game whose
 * `send` runs battle commands here instead of in the saved game (anything else is ignored).
 */
function PlaygroundBattle({ game, playground, onChange, onPlayAgain, onBack }: PlaygroundBattleProps) {
  const send = (action: Action) => {
    const command = battleCommandOf(action)
    // The update form (current => next) always works on the newest battle, even if two commands come quickly.
    if (command) onChange((current) => current && runPlaygroundCommand(current, command))
  }
  const result = playgroundResultLine(playground.battle.result)
  return (
    <article className="story-card">
      <h3>Practice battle</h3>
      <BattleView game={{ ...game, send }} owner={{ kind: 'fight', id: 'playground' }} battle={playground.battle} />
      {result && (
        <div className="story-outcome" role="status">
          <p>
            <strong>{result}</strong>
          </p>
        </div>
      )}
      <div className="button-row">
        <button type="button" className="buy-button" onClick={onPlayAgain}>
          Play again
        </button>
        <button type="button" className="buy-button" onClick={onBack}>
          Change setup
        </button>
      </div>
    </article>
  )
}

// ---------------------------------------------------------------------------
// The setup form
// ---------------------------------------------------------------------------

interface SetupFormProps {
  setup: PlaygroundSetup
  onChange: (setup: PlaygroundSetup) => void
  onPlay: () => void
}

/**
 * The form: map, troops, garrison level, enemies to add, challenge rating and Play,
 * then the enemies picked so far. The picked list is last, so however long it gets,
 * every button above it stays in the same place.
 */
function SetupForm({ setup, onChange, onPlay }: SetupFormProps) {
  const reason = whyCantPlay(setup)
  return (
    <article className="story-card playground">
      <h3>Battle playground</h3>
      <p>Try out the garrison battles. Nothing here touches your game.</p>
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
      <h4>Enemies</h4>
      <EnemyAdder setup={setup} onChange={onChange} />
      <NumberRow
        label="Enemy challenge rating"
        value={setup.challengeRating}
        max={MAX_PLAYGROUND_CR}
        onSet={(rating) => onChange({ ...setup, challengeRating: rating })}
      />
      <div className="button-row">
        <button type="button" className="buy-button" onClick={onPlay} disabled={reason !== null}>
          Play
        </button>
        <ReasonNote reason={reason} />
      </div>
      <h4>Enemies picked</h4>
      <PickedEnemies setup={setup} onChange={onChange} />
    </article>
  )
}

/** The two maps to pick from. The picked one is highlighted. */
function MapPicker({ map, onPick }: { map: PlaygroundMap; onPick: (map: PlaygroundMap) => void }) {
  const maps: { id: PlaygroundMap; label: string }[] = [
    { id: 'ambush', label: 'Convoy ambush' },
    { id: 'defense', label: 'Village gate' },
  ]
  return (
    <div className="button-row" role="group" aria-label="Map">
      {maps.map(({ id, label }) => (
        <button key={id} type="button" className={classNames('small-button', id === map && 'small-button-on')} onClick={() => onPick(id)}>
          {label}
        </button>
      ))}
    </div>
  )
}

/** One troop kind: its picture and name, and − / count / + to set how many fight. */
function TroopRow({ kind, count, onSet }: { kind: TroopKind; count: number; onSet: (count: number) => void }) {
  return (
    <li className="playground-row">
      <TroopPicture kind={kind} />
      <span className="playground-name">{troopName(kind, 2)}</span>
      <Stepper value={count} min={0} max={MAX_PLAYGROUND_TROOPS} label={troopName(kind, 2)} onSet={onSet} />
    </li>
  )
}

/** A labelled number from 1 to `max` (garrison level, challenge rating). */
function NumberRow({ label, value, max, onSet }: { label: string; value: number; max: number; onSet: (value: number) => void }) {
  return (
    <p className="playground-row">
      <span className="playground-name">{label}</span>
      <Stepper value={value} min={1} max={max} label={label} onSet={onSet} />
    </p>
  )
}

/** − / number box / + for a whole number kept from `min` to `max`. */
function Stepper({ value, min, max, label, onSet }: { value: number; min: number; max: number; label: string; onSet: (value: number) => void }) {
  const set = (next: number) => onSet(clampWhole(next, min, max))
  return (
    <span className="escort-setting">
      <button type="button" className="small-button" aria-label={`Fewer: ${label}`} disabled={value <= min} onClick={() => set(value - 1)}>
        −
      </button>
      <input type="number" min={min} max={max} step={1} value={value} aria-label={label} onChange={(event) => set(Number(event.target.value))} />
      <button type="button" className="small-button" aria-label={`More: ${label}`} disabled={value >= max} onClick={() => set(value + 1)}>
        +
      </button>
    </span>
  )
}

/** A drop-down of every enemy kind, Add, and how many are picked out of the most allowed. */
function EnemyAdder({ setup, onChange }: { setup: PlaygroundSetup; onChange: (setup: PlaygroundSetup) => void }) {
  const choices = enemyChoices()
  // Which kind the Add button adds: whatever is picked in the drop-down.
  const [adding, setAdding] = useState(choices[0]?.id ?? '')
  const full = setup.enemies.length >= MAX_PLAYGROUND_ENEMIES
  return (
    <div className="button-row">
      <select value={adding} aria-label="Enemy to add" onChange={(event) => setAdding(event.target.value)}>
        {choices.map((choice) => (
          <option key={choice.id} value={choice.id}>
            {choice.name}
          </option>
        ))}
      </select>
      <button type="button" className="small-button" disabled={full} onClick={() => onChange(withEnemyAdded(setup, adding))}>
        Add
      </button>
      <span className="shop-detail">
        {setup.enemies.length} of {MAX_PLAYGROUND_ENEMIES}
      </span>
    </div>
  )
}

/** The enemies picked so far, in order. Clicking one (×) takes it out. */
function PickedEnemies({ setup, onChange }: { setup: PlaygroundSetup; onChange: (setup: PlaygroundSetup) => void }) {
  return (
    <div className="button-row">
      {setup.enemies.length === 0 && <span className="shop-detail">No enemies yet.</span>}
      {setup.enemies.map((kind, index) => (
        <button key={index} type="button" className="small-button" aria-label={`Remove ${enemyName(kind)}`} onClick={() => onChange(withEnemyRemoved(setup, index))}>
          {enemyName(kind)} ×
        </button>
      ))}
    </div>
  )
}
