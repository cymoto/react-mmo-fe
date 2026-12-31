/**
 * The units on the battle board (part of BattleBoard.tsx): each one's sprite in
 * its tile's box, with its marks (poison, slow, Barrier, Determination, Bodyguard's chain) and its
 * HP / MP / Divinity bars on top. Which classes each gets is worked out in unitLook.ts.
 * While the enemy turn plays back, each enemy is drawn where the playback has got to
 * (see playback.ts): where it started until its walk plays, then tile by tile along it.
 * A thrall the lich raised isn't drawn until the lich's walk has played (see hasAppeared).
 */
import type { Battle } from '../../../battle/battleState'
import type { BattleUnit } from '../../../battle/units'
import { playsWalk } from '../controls/walkSteps'
import { standingRowFor } from '../../../sprites/attackRows'
import type { BattleControls } from '../controls/useBattleControls'
import { unitTitle } from '../battleText'
import { BarrierShield } from '../effects/BarrierShield'
import { UnitSprite } from '../units/UnitSprite'
import { DeterminationBubble } from './DeterminationBubble'
import { PoisonMark } from './PoisonMark'
import { SlowMark } from './SlowMark'
import { ChainMark } from './ChainMark'
import { UnitBars } from './UnitBars'
import { partyIndexOf, unitBox, unitClasses, unitsOnBoard } from './unitLook'
import { hasAppeared, unitAsPlayedBack } from './playback'
import type { Playback } from './usePlayback'

/** Everyone standing on the board, plus fallen allies lying where they fell (but not a thrall still to rise in the playback). */
export const BoardUnits = ({ battle, controls, playback }: { battle: Battle; controls: BattleControls; playback: Playback }) => {
  const walkerId = playback.walk?.walk.unitId
  const shownNow = unitsOnBoard(battle).filter((unit) => hasAppeared(playback.shown, unit))
  return (
    <>
      {shownNow.map((unit) => (
        <UnitOnBoard key={unit.id} unit={unitAsPlayedBack(battle, playback.shown, playback.walk, unit)} battle={battle} controls={controls} walking={unit.id === walkerId} />
      ))}
    </>
  )
}

/**
 * One unit, with a small HP bar laid over the bottom of its sprite (and MP / Divinity bars while
 * they aren't full). Greyed out once it has acted. The bars float on top (see UnitBars), so the
 * sprite gets the whole tile instead of being squashed to make room for them.
 */
const UnitOnBoard = ({ unit, battle, controls, walking }: { unit: BattleUnit; battle: Battle; controls: BattleControls; walking: boolean }) => {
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
      {/* The adventurer picked to move plays the walk row (until they stop walking), and so does an enemy walking
          on its turn; Penelope stands in her Bodyguard pose while she guards someone; everyone else stands idle. */}
      <UnitSprite unit={unit} partyIndex={partyIndexOf(battle, unit.id)} gear={controls.gearOf(unit)} row={standingRowFor(unit, walking || playsWalk(controls.mode, unit))} />
      {/* A green tint and drip on a unit a giant spider has poisoned. */}
      <PoisonMark unit={unit} />
      {/* An icy tint and a snowflake on a unit an ice drake has slowed. */}
      <SlowMark unit={unit} />
      {/* A small chain sign on Penelope and on the ally she guards (Bodyguard). */}
      <ChainMark unit={unit} />
      {/* A see-through shield over anyone whose Barrier is up, until it wears off (it goes under the HP bar). */}
      <BarrierShield unit={unit} />
      <UnitBars unit={unit} />
      {/* A "..." speech bubble while the Determination miracle is up (see DeterminationBubble.tsx). */}
      <DeterminationBubble unit={unit} />
    </div>
  )
}
