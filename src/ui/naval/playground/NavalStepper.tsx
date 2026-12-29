/** − / number box / + for a whole number kept from `min` to `max` (like the land playground's). */
export const NavalStepper = ({ value, min, max, label, onSet }: { value: number; min: number; max: number; label: string; onSet: (value: number) => void }) => {
  const set = (next: number) => onSet(Math.min(max, Math.max(min, Math.round(next) || 0)))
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
