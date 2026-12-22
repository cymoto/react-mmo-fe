/**
 * The menu after an adventurer has walked: Attack, their spells, Switch
 * weapon (if they carry a secondary one), Wait, Back.
 * A button is greyed out when nobody is in range for it, or the party is
 * out of the supply it uses (hovering it says which).
 */
import { SPELLS } from '../../game/battle/spells'
import type { Battle } from '../../game/battle/battleState'
import type { BattleUnit } from '../../game/battle/units'
import { supplyCost } from '../../game/battle/supplies'
import { gearInfo } from '../../game/gear'
import { RESOURCE_LABELS } from '../../game/map/resources'
import { hasAnyUse, type BattleControls, type Move } from './useBattleControls'

export function ActionMenu({ unit, battle, controls }: { unit: BattleUnit; battle: Battle; controls: BattleControls }) {
  const hasTarget = (move: Move) => hasAnyUse(battle, unit, move)
  // "Needs 1 arrows" style hint when the supplies don't cover the move.
  const shortOf = (move: Move) => {
    const cost = supplyCost(unit, move)
    return cost && battle.supplies[cost.kind] < cost.amount ? `Needs ${cost.amount} ${RESOURCE_LABELS[cost.kind].toLowerCase()}` : undefined
  }
  const picking = controls.mode.kind === 'targeting' ? controls.mode.move : null
  return (
    <div className="button-row battle-menu">
      <button type="button" className={buttonClass(picking === 'attack')} title={shortOf('attack')} disabled={!hasTarget('attack')} onClick={() => controls.pickMove('attack')}>
        Attack
      </button>
      {unit.spells.map((spell) => (
        <button key={spell} type="button" className={buttonClass(picking === spell)} title={shortOf(spell)} disabled={!hasTarget(spell)} onClick={() => controls.pickMove(spell)}>
          {SPELLS[spell].name} ({SPELLS[spell].cost} {SPELLS[spell].pays === 'mp' ? 'MP' : 'Divinity'})
        </button>
      ))}
      {unit.spareWeapon && (
        // Switching takes no action: the adventurer can still attack after.
        <button type="button" className="small-button" onClick={controls.switchWeapon}>
          Switch to {unit.spareWeapon.weapon ? gearInfo(unit.spareWeapon.weapon).name : 'bare hands'}
        </button>
      )}
      <button type="button" className="small-button" onClick={controls.wait}>
        Wait
      </button>
      <button type="button" className="small-button" onClick={controls.back}>
        Back
      </button>
    </div>
  )
}

function buttonClass(isPicked: boolean): string {
  return isPicked ? 'small-button small-button-on' : 'small-button'
}
