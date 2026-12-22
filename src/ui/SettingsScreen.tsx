import { useState } from 'react'
import { useSettings, type FightSpeed } from './settings'
import type { Game } from './useGame'

/** The speeds to choose from, in order, with their labels. */
const SPEEDS: { id: FightSpeed; label: string }[] = [
  { id: 'slow', label: 'Slow' },
  { id: 'normal', label: 'Normal' },
  { id: 'fast', label: 'Fast' },
]

/** The Settings tab: the fight card speed (kept on this device only), and resetting the save. */
export function SettingsScreen({ game }: { game: Game }) {
  const { settings, change } = useSettings()
  return (
    <section className="panel" aria-labelledby="settings-title">
      <h2 id="settings-title">Settings</h2>
      <h3>Fight card speed</h3>
      <p className="shop-detail">How fast attacks, spells and abilities play out in battle.</p>
      <div className="button-row" role="radiogroup" aria-label="Fight card speed">
        {SPEEDS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={settings.fightSpeed === id}
            className={settings.fightSpeed === id ? 'small-button small-button-picked' : 'small-button'}
            disabled={settings.fightSpeed === id}
            onClick={() => change({ fightSpeed: id })}
          >
            {label}
          </button>
        ))}
      </div>
      <ResetSave onReset={game.startOver} />
    </section>
  )
}

/**
 * Reset save: starts the whole game over. It asks once more first, right here
 * on the page, since it can't be undone.
 */
function ResetSave({ onReset }: { onReset: () => void }) {
  const [asking, setAsking] = useState(false)
  return (
    <>
      <h3>Reset save</h3>
      {!asking && (
        <>
          <p className="shop-detail">Start the whole game over from nothing.</p>
          <button type="button" className="small-button" onClick={() => setAsking(true)}>
            Reset save
          </button>
        </>
      )}
      {asking && (
        <>
          <p className="shop-detail">This wipes your copper, heroes, gear, map and quests, here and in your online save. It can't be undone.</p>
          <div className="button-row">
            <button
              type="button"
              className="small-button small-button-danger"
              onClick={() => {
                onReset()
                setAsking(false)
              }}
            >
              Yes, start over
            </button>
            <button type="button" className="small-button" onClick={() => setAsking(false)}>
              Cancel
            </button>
          </div>
        </>
      )}
    </>
  )
}
