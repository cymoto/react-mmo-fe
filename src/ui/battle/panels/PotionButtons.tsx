/**
 * The "Use potion" buttons, under the menu of a rifleman in a boarding battle (see
 * src/battle/boarding/potions.ts): one button for each hurt ally right next to them,
 * with how many potions are left. Using one heals that ally and ends the rifleman's go.
 * Units that carry no potions (everyone but a boarding battle's riflemen) get no buttons.
 */
import type { Battle } from '../../../battle/battleState'
import { potionsLeft, potionTargets } from '../../../battle/boarding/potions'
import type { BattleUnit } from '../../../battle/units'

interface PotionButtonsProps {
  unit: BattleUnit
  battle: Battle
  /** Uses a potion on the ally with this id. */
  onUse: (targetId: string) => void
}

export function PotionButtons({ unit, battle, onUse }: PotionButtonsProps) {
  if (unit.potions === undefined) return null
  const left = potionsLeft(unit)
  const targets = potionTargets(battle, unit)
  return (
    <div className="button-row battle-menu">
      {targets.length === 0 ? (
        <button type="button" className="small-button" disabled title={left === 0 ? 'No potions left' : 'Nobody hurt right next to them'}>
          Use potion ({left} left)
        </button>
      ) : (
        targets.map((target) => (
          <button key={target.id} type="button" className="small-button" onClick={() => onUse(target.id)}>
            Use potion on {target.name} ({left} left)
          </button>
        ))
      )}
    </div>
  )
}
