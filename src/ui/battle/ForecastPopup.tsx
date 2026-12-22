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
import type { Battle } from '../../game/battle/battleState'
import type { BattleUnit } from '../../game/battle/units'
import type { BattleControls, Forecast } from './useBattleControls'
import { UnitSprite } from './UnitSprite'

export function ForecastPopup({ forecast, battle, controls }: { forecast: Forecast; battle: Battle; controls: BattleControls }) {
  const { attacker, target, hit } = forecast
  const enemyNearTop = target.tile.y < battle.map.rows / 2
  return (
    <div className={enemyNearTop ? 'forecast forecast-bottom' : 'forecast'} aria-live="polite">
      <ForecastSide unit={attacker} battle={battle} controls={controls} />
      <dl className="forecast-numbers">
        <div>
          <dt>Damage</dt>
          <dd>{damageText(hit.minDamage, hit.maxDamage)}</dd>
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
function ForecastSide({ unit, battle, controls }: { unit: BattleUnit; battle: Battle; controls: BattleControls }) {
  const partyIndex = battle.units.filter((u) => u.side === 'party').findIndex((u) => u.id === unit.id)
  return (
    <div className="forecast-side">
      <div className={unit.side === 'enemy' ? 'forecast-sprite unit-enemy' : 'forecast-sprite'}>
        <UnitSprite unit={unit} partyIndex={partyIndex} gear={controls.gearOf(unit)} />
      </div>
      <p className="unit-info-name">{unit.name}</p>
      <p className="unit-info-detail">
        HP {unit.hp} / {unit.maxHp}
      </p>
    </div>
  )
}

/** "7" when both ends match, otherwise "5-7". */
function damageText(min: number, max: number): string {
  return min === max ? String(min) : `${min}-${max}`
}
