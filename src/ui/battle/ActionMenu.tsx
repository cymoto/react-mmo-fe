/**
 * The menu after an adventurer has walked: Attack, their spells, Wait, Back.
 * A button is greyed out when nobody is in range for it.
 */
import { SPELLS } from '../../game/battle/spells'
import type { Battle } from '../../game/battle/battleState'
import type { BattleUnit } from '../../game/battle/units'
import { canUse, type BattleControls, type Move } from './useBattleControls'

export function ActionMenu({ unit, battle, controls }: { unit: BattleUnit; battle: Battle; controls: BattleControls }) {
  const hasTarget = (move: Move) => battle.units.some((target) => canUse(unit, move, target))
  const picking = controls.mode.kind === 'targeting' ? controls.mode.move : null
  return (
    <div className="button-row battle-menu">
      <button type="button" className={buttonClass(picking === 'attack')} disabled={!hasTarget('attack')} onClick={() => controls.pickMove('attack')}>
        Attack
      </button>
      {unit.spells.map((spell) => (
        <button key={spell} type="button" className={buttonClass(picking === spell)} disabled={!hasTarget(spell)} onClick={() => controls.pickMove(spell)}>
          {SPELLS[spell].name} ({SPELLS[spell].cost} {SPELLS[spell].pays === 'mp' ? 'MP' : 'Divinity'})
        </button>
      ))}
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
