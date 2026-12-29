/**
 * The battle playground's enemy pickers: a drop-down to add enemies, and the
 * list of enemies picked so far (click one to take it out).
 */
import { useState } from 'react'
import type { PlaygroundSetup } from '../../../battle/setup/playground'
import { enemyChoices, enemyName, MAX_PLAYGROUND_ENEMIES, withEnemyAdded, withEnemyRemoved } from './playgroundSetup'

/** A drop-down of every enemy kind, Add, and how many are picked out of the most allowed. */
export const EnemyAdder = ({ setup, onChange }: { setup: PlaygroundSetup; onChange: (setup: PlaygroundSetup) => void }) => {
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
export const PickedEnemies = ({ setup, onChange }: { setup: PlaygroundSetup; onChange: (setup: PlaygroundSetup) => void }) => {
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
