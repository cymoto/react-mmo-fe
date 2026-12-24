/**
 * The Info tab's battle playground: try out any battle without risking
 * anything. Pick the map (ambushed convoy, village gate or a regular quest
 * battle), how many of each troop, which heroes (made up here or your own
 * hired ones), which enemies (and a boss on the regular map), the garrison
 * level and the enemies' challenge rating, then press Play.
 *
 * The battle runs on the same rules and battle screen as a real fight, but
 * it lives only in this screen's state (useState), never in the saved game:
 * each command the battle screen sends is run here, on the playground's own
 * battle (see battle/playground.ts and core/battleCommands.ts).
 */
import { useState } from 'react'
import { createPlaygroundBattle, heroesOf, runPlaygroundCommand, type Playground, type PlaygroundMap, type PlaygroundSetup } from '../../../battle/playground'
import { TROOP_KINDS, type TroopKind } from '../../../config/troops'
import type { Action } from '../../../core/actions'
import type { GearId } from '../../../gear/gear'
import type { Adventurer } from '../../../heroes/adventurers'
import { battleCommandOf } from '../../../core/battleCommands'
import { BattleView } from '../../battle/BattleView'
import { NavalPlayground } from '../../naval/NavalPlayground'
import { classNames } from '../../shared/classNames'
import {
  armorChoices,
  bossChoices,
  clampWhole,
  defaultHeroDraft,
  defaultPlaygroundSetup,
  enemyChoices,
  enemyName,
  heroLabel,
  madeUpHero,
  MAX_HERO_STAT,
  MAX_PLAYGROUND_CR,
  MAX_PLAYGROUND_ENEMIES,
  MAX_PLAYGROUND_HEROES,
  MAX_PLAYGROUND_LEVEL,
  MAX_PLAYGROUND_TROOPS,
  playgroundResultLine,
  spellChoices,
  weaponChoices,
  whyCantPlay,
  withEnemyAdded,
  withEnemyRemoved,
  withHeroAdded,
  withHeroRemoved,
  withSpellToggled,
  withTroopCount,
  type Choice,
  type HeroDraft,
} from './playgroundSetup'
import { ReasonNote } from '../../shared/ReasonNote'
import { TroopPicture } from '../../shared/TroopPicture'
import { troopName } from '../../shared/text/troopWords'
import type { Game } from '../../useGame'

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
  // True while the naval battleground is open instead (its own setup and sea battle, see naval/NavalPlayground.tsx).
  const [naval, setNaval] = useState(false)

  const play = () => {
    setPlayground(createPlaygroundBattle(setup, newSeed()))
    setRound((count) => count + 1)
  }

  if (naval) return <NavalPlayground onBack={() => setNaval(false)} />
  if (!playground)
    return (
      <>
        <div className="button-row">
          <button type="button" className="small-button" onClick={() => setNaval(true)}>
            Naval battle
          </button>
        </div>
        <SetupForm setup={setup} hired={game.state.adventurers} onChange={setSetup} onPlay={play} />
      </>
    )
  return (
    <PlaygroundBattle
      key={round}
      game={game}
      heroes={heroesOf(setup)}
      playground={playground}
      onChange={setPlayground}
      onPlayAgain={play}
      onBack={() => setPlayground(null)}
    />
  )
}

// ---------------------------------------------------------------------------
// The battle
// ---------------------------------------------------------------------------

interface PlaygroundBattleProps {
  game: Game
  /** The playground's heroes, so the battle screen can find their gear and info like any adventurer's. */
  heroes: readonly Adventurer[]
  playground: Playground
  onChange: (update: (playground: Playground | null) => Playground | null) => void
  onPlayAgain: () => void
  onBack: () => void
}

/**
 * The battle screen on the playground's battle. It's handed a copy of the game whose
 * `send` runs battle commands here instead of in the saved game (anything else is ignored),
 * and whose adventurer list has the playground's heroes in front, so the screen draws their
 * armor and shows their info popup. The copy is only for this screen: the save never sees it.
 */
function PlaygroundBattle({ game, heroes, playground, onChange, onPlayAgain, onBack }: PlaygroundBattleProps) {
  const send = (action: Action) => {
    const command = battleCommandOf(action)
    // The update form (current => next) always works on the newest battle, even if two commands come quickly.
    if (command) onChange((current) => current && runPlaygroundCommand(current, command))
  }
  const result = playgroundResultLine(playground.battle.result)
  const state = { ...game.state, adventurers: [...heroes, ...game.state.adventurers] }
  return (
    <article className="story-card">
      <h3>Practice battle</h3>
      <BattleView game={{ ...game, state, send }} owner={{ kind: 'fight', id: 'playground' }} battle={playground.battle} />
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
function SetupForm({ setup, hired, onChange, onPlay }: SetupFormProps) {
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
        <button type="button" className="buy-button" onClick={onPlay} disabled={reason !== null}>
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
function MapPicker({ map, onPick }: { map: PlaygroundMap; onPick: (map: PlaygroundMap) => void }) {
  const maps: { id: PlaygroundMap; label: string }[] = [
    { id: 'ambush', label: 'Convoy ambush' },
    { id: 'defense', label: 'Village gate' },
    { id: 'quest', label: 'Regular battle' },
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

// ---------------------------------------------------------------------------
// Heroes and the boss
// ---------------------------------------------------------------------------

/**
 * "Make a hero": pick a weapon, armor, one stat level for all six stats and any spells
 * or miracles, then Add hero. What's picked here stays in this part of the form
 * (useState) until it's added, so it can make several heroes alike.
 */
function HeroMaker({ setup, onChange }: { setup: PlaygroundSetup; onChange: (setup: PlaygroundSetup) => void }) {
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
        <button type="button" className="small-button" disabled={full} onClick={() => onChange(withHeroAdded(setup, madeUpHero(draft, heroesOf(setup))))}>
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
function GearSelect({ label, value, choices, onPick }: { label: string; value: GearId | null; choices: Choice<GearId>[]; onPick: (id: GearId | null) => void }) {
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
function HiredHeroAdder({ setup, hired, onChange }: { setup: PlaygroundSetup; hired: readonly Adventurer[]; onChange: (setup: PlaygroundSetup) => void }) {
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

/** A drop-down of quest villains to fight as a boss, or none. Only the regular battle has a boss, so it's greyed out on the others. */
function BossPicker({ setup, onChange }: { setup: PlaygroundSetup; onChange: (setup: PlaygroundSetup) => void }) {
  const regular = setup.map === 'quest'
  return (
    <p className="playground-row">
      <span className="playground-name">Boss (regular battle)</span>
      <select value={setup.boss ?? ''} aria-label="Boss" disabled={!regular} onChange={(event) => onChange({ ...setup, boss: event.target.value || null })}>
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

/** The heroes picked so far, in order. Clicking one (×) takes it out. */
function PickedHeroes({ setup, onChange }: { setup: PlaygroundSetup; onChange: (setup: PlaygroundSetup) => void }) {
  return (
    <div className="button-row">
      {heroesOf(setup).length === 0 && <span className="shop-detail">No heroes yet.</span>}
      {heroesOf(setup).map((hero, index) => (
        <button key={hero.id} type="button" className="small-button" aria-label={`Remove ${hero.name}`} onClick={() => onChange(withHeroRemoved(setup, index))}>
          {heroLabel(hero)} ×
        </button>
      ))}
    </div>
  )
}
