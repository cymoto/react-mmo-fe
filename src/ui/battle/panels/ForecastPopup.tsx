/**
 * The forecast over the map while you're about to hit an enemy: your
 * adventurer on the left, the enemy on the right, with the enemy's chance to
 * dodge and the damage you'd do.
 *
 * It sits at the top of the board, or the bottom if the enemy is in the top
 * half, so it never covers who you're aiming at. Clicks go straight through
 * it (CSS "pointer-events: none"), so you can still click the enemy.
 * Enemy attacks never show one: it's only drawn from the player's controls.
 */
import type { Battle } from '../../../battle/battleState'
import type { BattleUnit } from '../../../battle/units'
import { rangeText } from '../../shared/text/wording'
import { partyIndexOf } from '../board/unitLook'
import type { Forecast } from '../controls/battleTargets'
import type { BattleControls } from '../controls/useBattleControls'
import { UnitSprite } from '../units/UnitSprite'

export const ForecastPopup = ({ forecast, battle, controls }: { forecast: Forecast; battle: Battle; controls: BattleControls }) => {
  const { attacker, target, hit } = forecast
  // In the top half of the board, the popup moves to the bottom so it doesn't cover the enemy.
  const enemyNearTop = target.tile.y < battle.map.rows / 2
  return (
    <div className={enemyNearTop ? 'forecast forecast-bottom' : 'forecast'} aria-live="polite">
      <ForecastSide unit={attacker} battle={battle} controls={controls} />
      <dl className="forecast-numbers">
        <div>
          <dt>Damage</dt>
          <dd>{rangeText(hit.minDamage, hit.maxDamage)}</dd>
        </div>
        <div>
          <dt>Dodge</dt>
          <dd>{hit.dodgePercent}%</dd>
        </div>
      </dl>
      <ForecastSide unit={target} battle={battle} controls={controls} />
    </div>
  )
}

/** One side of the forecast: the unit's picture, name and HP. */
const ForecastSide = ({ unit, battle, controls }: { unit: BattleUnit; battle: Battle; controls: BattleControls }) => {
  return (
    <div className="forecast-side">
      <div className={unit.side === 'enemy' ? 'forecast-sprite unit-enemy' : 'forecast-sprite'}>
        <UnitSprite unit={unit} partyIndex={partyIndexOf(battle, unit.id)} gear={controls.gearOf(unit)} />
      </div>
      <p className="unit-info-name">{unit.name}</p>
      <p className="unit-info-detail">
        HP {unit.hp} / {unit.maxHp}
      </p>
    </div>
  )
}
