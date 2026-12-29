import { useState } from 'react'
import { useSettings, type FightSpeed } from './settings'
import type { Game } from '../useGame'
import { classNames } from '../shared/classNames'

/** The speeds to choose from, in order, with their labels. */
const SPEEDS: { id: FightSpeed; label: string }[] = [
  { id: 'slow', label: 'Slow' },
  { id: 'normal', label: 'Normal' },
  { id: 'fast', label: 'Fast' },
]

/** The Settings tab: the fight card speed (kept on this device only), and resetting the save. */
export const SettingsScreen = ({ game }: { game: Game }) => {
  return (
    <section className="panel" aria-labelledby="settings-title">
      <h2 id="settings-title">Settings</h2>
      <FightSpeedPicker />
      <ResetSave onReset={game.startOver} />
    </section>
  )
}

/** One button per fight speed, working like radio buttons: the current one is marked and greyed out. */
const FightSpeedPicker = () => {
  // The settings come from the SettingsProvider around the page (see settings.tsx), not from the game state.
  const { settings, change } = useSettings()
  return (
    <>
      <h3>Fight card speed</h3>
      <p className="shop-detail">How fast attacks, spells and abilities play out in battle.</p>
      <div className="button-row" role="radiogroup" aria-label="Fight card speed">
        {SPEEDS.map(({ id, label }) => (
          <SpeedButton key={id} label={label} isCurrent={settings.fightSpeed === id} onPick={() => change({ fightSpeed: id })} />
        ))}
      </div>
    </>
  )
}

/** One speed's button. role="radio" and aria-checked tell screen readers it's one choice of several. */
const SpeedButton = ({ label, isCurrent, onPick }: { label: string; isCurrent: boolean; onPick: () => void }) => {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={isCurrent}
      className={classNames('small-button', isCurrent && 'small-button-picked')}
      disabled={isCurrent}
      onClick={onPick}
    >
      {label}
    </button>
  )
}

/**
 * Reset save: starts the whole game over. It asks once more first, right here
 * on the page, since it can't be undone.
 */
const ResetSave = ({ onReset }: { onReset: () => void }) => {
  // True while the "are you sure?" question is showing. Screen state only.
  const [asking, setAsking] = useState(false)
  const confirm = () => {
    onReset()
    setAsking(false)
  }
  return (
    <>
      <h3>Reset save</h3>
      {asking ? <ConfirmReset onConfirm={confirm} onCancel={() => setAsking(false)} /> : <AskToReset onAsk={() => setAsking(true)} />}
    </>
  )
}

/** The first step: what Reset save does, and its button. */
const AskToReset = ({ onAsk }: { onAsk: () => void }) => {
  return (
    <>
      <p className="shop-detail">Start the whole game over from nothing.</p>
      <button type="button" className="small-button" onClick={onAsk}>
        Reset save
      </button>
    </>
  )
}

/** The second step: what will be lost, then "Yes, start over" or Cancel. */
const ConfirmReset = ({ onConfirm, onCancel }: { onConfirm: () => void; onCancel: () => void }) => {
  return (
    <>
      <p className="shop-detail">This wipes your copper, heroes, gear, map and quests, here and in your online save. It can't be undone.</p>
      <div className="button-row">
        <button type="button" className="small-button small-button-danger" onClick={onConfirm}>
          Yes, start over
        </button>
        <button type="button" className="small-button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </>
  )
}
