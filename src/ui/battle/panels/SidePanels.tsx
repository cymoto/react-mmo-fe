/**
 * The info panels on either side of the battle board (see BattleView.tsx): the
 * picked adventurer's (or troop's) gear and stats on the left, and the clicked
 * enemy's numbers on the right. Both are drawn by UnitInfoPopup.tsx.
 */
import { useState } from 'react'
import type { Battle } from '../../../battle/battleState'
import { enemyInfo, structureInfo, troopInfo, unitInfo, type UnitInfo } from '../../../battle/descriptions/unitInfo'
import type { BattleUnit } from '../../../battle/units'
import { findAdventurer, type Adventurer } from '../../../heroes/adventurers'
import { unitPortraitLayers, type SpriteLayer } from '../../../sprites/unitSprites'
import type { Game } from '../../useGame'
import type { BattleControls } from '../controls/useBattleControls'
import { UnitInfoPopup } from './UnitInfoPopup'

/**
 * The gear and stats popup for the adventurer the player picked. It shows
 * while they choose where to walk and what to do (not while they walk),
 * and stays closed after × until another adventurer is picked.
 */
export const PickedUnitPopup = ({ game, battle, controls }: { game: Game; battle: Battle; controls: BattleControls }) => {
  // The id of the adventurer whose popup was closed with ×. Picking someone else shows it again.
  const [closedFor, setClosedFor] = useState<string | null>(null)
  const unit = controls.selected
  const info = unit && pickedInfo(game.state.adventurers, unit)
  const picking = controls.mode.kind !== 'idle' && controls.mode.kind !== 'walking'
  if (!unit || !info || !picking || closedFor === unit.id || battle.result !== 'fighting') return null
  return <UnitInfoPopup info={info} portrait={pickedPortrait(game.state.adventurers, unit)} onClose={() => setClosedFor(unit.id)} />
}

/** The popup's info for a picked unit: an adventurer's (looked up on the roster) or a garrison troop's, or null. */
const pickedInfo = (adventurers: Adventurer[], unit: BattleUnit): UnitInfo | null => {
  const adventurer = findAdventurer(adventurers, unit.id)
  return adventurer ? unitInfo(adventurer, unit) : troopInfo(unit)
}

/** The picked unit's portrait: a hero's face and hair in the armor they wear (looked up on the roster), or a troop in its outfit. */
const pickedPortrait = (adventurers: Adventurer[], unit: BattleUnit): SpriteLayer[] => {
  return unitPortraitLayers(unit, findAdventurer(adventurers, unit.id)?.gear.armor ?? null)
}

/** The info for the enemy (or the cart, or a gate door) the player clicked, until × or until it falls. */
export const InspectedEnemyPopup = ({ battle, controls }: { battle: Battle; controls: BattleControls }) => {
  const unit = controls.inspected
  if (!unit || battle.result !== 'fighting') return null
  return <UnitInfoPopup info={unit.structure ? structureInfo(unit) : enemyInfo(unit)} enemy onClose={controls.stopInspecting} />
}
