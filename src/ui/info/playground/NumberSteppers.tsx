/**
 * Whole-number pickers for the battle playground's form: − / number box / +,
 * alone (Stepper) or with a label in a row (NumberRow).
 */
import { clampWhole } from './playgroundSetup'

/** A labelled number from 1 to `max` (garrison level, challenge rating). */
export const NumberRow = ({ label, value, max, onSet }: { label: string; value: number; max: number; onSet: (value: number) => void }) => {
  return (
    <p className="playground-row">
      <span className="playground-name">{label}</span>
      <Stepper value={value} min={1} max={max} label={label} onSet={onSet} />
    </p>
  )
}

/** − / number box / + for a whole number kept from `min` to `max`. */
export const Stepper = ({ value, min, max, label, onSet }: { value: number; min: number; max: number; label: string; onSet: (value: number) => void }) => {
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
