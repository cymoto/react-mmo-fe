/**
 * The menu after an adventurer has walked: Attack, their spells, Switch
 * weapon (if they carry a secondary one), Wait, Back.
 * A button is greyed out when nobody is in range for it, or the party is
 * out of the supply it uses (hovering it says which). Hovering (or tabbing
 * to) Attack or a spell shows its range and who it reaches on the board.
 */
import type { Battle } from '../../battle/battleState'
import type { BattleUnit } from '../../battle/units'
import { spellButtonLabel, supplyShortNote, switchWeaponLabel } from './battleText'
import { hasAnyUse, type BattleControls, type Move } from './useBattleControls'

export function ActionMenu({ unit, battle, controls }: { unit: BattleUnit; battle: Battle; controls: BattleControls }) {
  // The move picked and waiting for a target, which is drawn pressed in.
  const picking = controls.mode.kind === 'targeting' ? controls.mode.move : null
  /** One button for Attack or a spell. */
  const moveButton = (move: Move, label: string) => (
    <button
      key={move}
      type="button"
      className={buttonClass(picking === move)}
      title={supplyShortNote(battle, unit, move)}
      disabled={!hasAnyUse(battle, unit, move)}
      onClick={() => controls.pickMove(move)}
      onPointerEnter={() => controls.previewMove(move)}
      onPointerLeave={() => controls.previewMove(null)}
      onFocus={() => controls.previewMove(move)}
      onBlur={() => controls.previewMove(null)}
    >
      {label}
    </button>
  )
  return (
    <div className="button-row battle-menu">
      {moveButton('attack', 'Attack')}
      {unit.spells.map((spell) => moveButton(spell, spellButtonLabel(spell)))}
      {unit.spareWeapon && (
        // Switching takes no action: the adventurer can still attack after.
        <button type="button" className="small-button" onClick={controls.switchWeapon}>
          {switchWeaponLabel(unit)}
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

/** A menu button, drawn pressed in while its move is the one picked. */
function buttonClass(isPicked: boolean): string {
  return isPicked ? 'small-button small-button-on' : 'small-button'
}
