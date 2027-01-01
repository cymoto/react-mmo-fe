/**
 * What aiming at a tile shows on the board (the orange tiles): an aimed spell (Fireball, Lightning
 * Bolt), Noelani's Dash and Vairess's Fairydust and Blink. Plain functions of the battle and the
 * current mode (see battleModes.ts), so they can be tested without drawing anything.
 */
import { aimTiles, hitTiles } from '../../../battle/magic/aimedSpells'
import type { Battle } from '../../../battle/battleState'
import { tileKey, type Tile } from '../../../battle/grid'
import type { SpellId } from '../../../battle/magic/spells'
import { canAfford } from '../../../battle/party/supplies'
import type { BattleUnit } from '../../../battle/units'
import { dashLandings } from '../../../uniqueHeroes/combat/dash'
import { fairydustArea } from '../../../uniqueHeroes/combat/talents/fairydust'
import { talentAimTiles } from '../../../uniqueHeroes/combat/talents/useFaeTalent'
import { aimedSpellOf, aimedTalentOf, hoveredTile, isDashing, type Mode, type TalentMove } from './battleModes'
import { keysOf } from './battleTargets'

/** What aiming a spell like Fireball shows on the board. */
export interface Aiming {
  /** The aimed spell being aimed, or null when not aiming one. */
  aiming: SpellId | null
  /** Tile keys the spell can be aimed at. */
  aimable: Set<string>
  /** Tile keys the spell would hit, aimed at the tile under the mouse. */
  aimHits: Set<string>
  /** The tile under the mouse (while the menu is open). */
  hovered: Tile | undefined
}

/**
 * For an aimed spell (Fireball, Lightning Bolt): the spell being aimed, the tiles it can be aimed at,
 * the tiles it would hit from the tile under the mouse, and that tile. Empty sets when not aiming
 * (or when the party can't pay for the spell).
 */
export const aimingInfo = (battle: Battle, mode: Mode, selected: BattleUnit | undefined): Aiming => {
  const aiming = aimedSpellOf(mode)
  const hovered = hoveredTile(mode)
  if (isDashing(mode) && selected) return dashAiming(battle, selected, hovered)
  const talent = aimedTalentOf(mode)
  if (talent && selected) return talentAiming(battle, selected, talent, hovered)
  const canAim = aiming && selected && canAfford(battle, selected, aiming)
  const aimable = canAim ? keysOf(aimTiles(battle, selected, aiming)) : new Set<string>()
  const aimsHere = canAim && hovered && aimable.has(tileKey(hovered))
  const aimHits = aimsHere ? keysOf(hitTiles(battle, selected, aiming, hovered)) : new Set<string>()
  return { aiming, aimable, aimHits, hovered }
}

/**
 * Picking where Noelani Dashes (see uniqueHeroes/combat/dash.ts): her landing tiles light up
 * orange like an aimed spell's, and the one under the mouse (or keys) is marked as where she'd land.
 * (`aiming` stays null: it's not a spell.)
 */
const dashAiming = (battle: Battle, unit: BattleUnit, hovered: Tile | undefined): Aiming => {
  const aimable = keysOf(dashLandings(battle, unit))
  const aimHits = hovered && aimable.has(tileKey(hovered)) ? new Set([tileKey(hovered)]) : new Set<string>()
  return { aiming: null, aimable, aimHits, hovered }
}

/**
 * Aiming Vairess's Fairydust or Blink (see uniqueHeroes/combat/talents/): where it can go lights up
 * orange, and under the mouse (or keys) is what it would cover: Fairydust's 3x3 square, or the one
 * tile Blink lands on. (`aiming` stays null: it's not a spell.)
 */
const talentAiming = (battle: Battle, unit: BattleUnit, talent: TalentMove, hovered: Tile | undefined): Aiming => {
  const aimable = keysOf(talentAimTiles(battle, unit, talent))
  if (!hovered || !aimable.has(tileKey(hovered))) return { aiming: null, aimable, aimHits: new Set(), hovered }
  const covered = talent === 'fairydust' ? fairydustArea(battle, hovered) : [hovered]
  return { aiming: null, aimable, aimHits: keysOf(covered), hovered }
}
