/**
 * The units on the battle board (part of BattleBoard.tsx): each one's sprite in
 * its tile's box, with its marks (poison, slow, Barrier, Determination) and its
 * HP / MP / Divinity bars on top. Which classes each gets is worked out in unitLook.ts.
 */
import type { Battle } from '../../../battle/battleState'
import type { BattleUnit } from '../../../battle/units'
import { playsWalk } from '../controls/walkSteps'
import type { BattleControls } from '../controls/useBattleControls'
import { unitTitle } from '../battleText'
import { BarrierShield } from '../effects/BarrierShield'
import { UnitSprite } from '../units/UnitSprite'
import { DeterminationBubble } from './DeterminationBubble'
import { PoisonMark } from './PoisonMark'
import { SlowMark } from './SlowMark'
import { UnitBars } from './UnitBars'
import { partyIndexOf, unitBox, unitClasses, unitsOnBoard } from './unitLook'

/** Everyone standing on the board, plus fallen allies lying where they fell. */
export const BoardUnits = ({ battle, controls }: { battle: Battle; controls: BattleControls }) => {
  return (
    <>
      {unitsOnBoard(battle).map((unit) => (
        <UnitOnBoard key={unit.id} unit={unit} battle={battle} controls={controls} />
      ))}
    </>
  )
}

/**
 * One unit, with a small HP bar laid over the bottom of its sprite (and MP / Divinity bars while
 * they aren't full). Greyed out once it has acted. The bars float on top (see UnitBars), so the
 * sprite gets the whole tile instead of being squashed to make room for them.
 */
const UnitOnBoard = ({ unit, battle, controls }: { unit: BattleUnit; battle: Battle; controls: BattleControls }) => {
  const { cols, rows } = battle.map
  return (
    <div
      className={unitClasses(battle, unit, controls.selected?.id)}
      title={unitTitle(unit)}
      style={unitBox(controls.drawnTile(unit), cols, rows)}
      // For the smoke tests: which side the unit is on, and its structure (a cart or a door) if it is one.
      data-testid="battle-unit"
      data-side={unit.side}
      data-structure={unit.structure ?? undefined}
    >
      {/* The adventurer picked to move plays the walk row (until they stop walking); everyone else stands idle. */}
      <UnitSprite unit={unit} partyIndex={partyIndexOf(battle, unit.id)} gear={controls.gearOf(unit)} row={playsWalk(controls.mode, unit) ? 'walk' : 'idle'} />
      {/* A green tint and drip on a unit a giant spider has poisoned. */}
      <PoisonMark unit={unit} />
      {/* An icy tint and a snowflake on a unit an ice drake has slowed. */}
      <SlowMark unit={unit} />
      {/* A see-through shield over anyone whose Barrier is up, until it wears off (it goes under the HP bar). */}
      <BarrierShield unit={unit} />
      <UnitBars unit={unit} />
      {/* A "..." speech bubble while the Determination miracle is up (see DeterminationBubble.tsx). */}
      <DeterminationBubble unit={unit} />
    </div>
  )
}
