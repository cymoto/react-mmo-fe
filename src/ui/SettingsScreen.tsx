import { useSettings, type FightSpeed } from './settings'

/** The speeds to choose from, in order, with their labels. */
const SPEEDS: { id: FightSpeed; label: string }[] = [
  { id: 'slow', label: 'Slow' },
  { id: 'normal', label: 'Normal' },
  { id: 'fast', label: 'Fast' },
]

/** The Settings tab: choices kept on this device only. */
export function SettingsScreen() {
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
    </section>
  )
}
