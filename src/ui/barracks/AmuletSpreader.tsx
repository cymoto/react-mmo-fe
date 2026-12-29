/**
 * The amulet points spreader: where the player chooses which stats an amulet's points go into.
 *
 * Six rows, one per stat, each with a − and a + button and the points placed there.
 * "Points left" counts down as points are placed; the confirm button only works once
 * every point is placed (an amulet's points must all be used). Back closes it without
 * changing anything.
 *
 * The spread being made is screen state only (useState) until the player confirms; the
 * rules for + and − live in src/gear/amuletPicker.ts.
 */
import { useState } from 'react'
import { amuletName, amuletPoints, type AmuletPoints, type AmuletTier } from '../../gear/amulets'
import { addPoint, pointsLeft, removePoint } from '../../gear/amuletPicker'
import { STAT_INFO, STAT_NAMES, type StatName } from '../../heroes/stats'

interface AmuletSpreaderProps {
  tier: AmuletTier
  /** The spread to start from: empty for a new amulet, the current one for "Change stats". */
  start: AmuletPoints
  /** The words on the confirm button, like "Equip" or "Save stats". */
  confirmLabel: string
  onConfirm: (points: AmuletPoints) => void
  onBack: () => void
}

export const AmuletSpreader = ({ tier, start, confirmLabel, onConfirm, onBack }: AmuletSpreaderProps) => {
  const [spread, setSpread] = useState<AmuletPoints>(start)
  const left = pointsLeft(tier, spread)
  return (
    <div className="amulet-spreader">
      <p className="shop-detail">
        Choose where the <strong>{amuletName(tier)}</strong>’s {amuletPoints(tier)} stat points go.
      </p>
      <ul className="amulet-spread">
        {STAT_NAMES.map((stat) => (
          <StatRow key={stat} stat={stat} count={spread[stat] ?? 0} canAdd={left > 0} onAdd={() => setSpread(addPoint(tier, spread, stat))} onRemove={() => setSpread(removePoint(spread, stat))} />
        ))}
      </ul>
      <p className="shop-detail">
        Points left: <strong>{left}</strong>
      </p>
      <div className="slot-picker-footer">
        <button type="button" className="buy-button" disabled={left !== 0} onClick={() => onConfirm(spread)}>
          {confirmLabel}
        </button>
        <button type="button" className="small-button" onClick={onBack}>
          Back
        </button>
      </div>
    </div>
  )
}

/** One stat: its name, a − button (greyed out at 0), the points placed, and a + button (greyed out with none left). */
const StatRow = ({ stat, count, canAdd, onAdd, onRemove }: { stat: StatName; count: number; canAdd: boolean; onAdd: () => void; onRemove: () => void }) => {
  const { label } = STAT_INFO[stat]
  return (
    <li className="amulet-spread-row">
      <span>{label}</span>
      <button type="button" className="small-button" aria-label={`One less ${label}`} disabled={count === 0} onClick={onRemove}>
        −
      </button>
      <strong className="amulet-spread-count">{count}</strong>
      <button type="button" className="small-button" aria-label={`One more ${label}`} disabled={!canAdd} onClick={onAdd}>
        +
      </button>
    </li>
  )
}
