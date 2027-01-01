/**
 * The attack preview: on the enemy turn, just before an enemy's fight card opens, the board
 * shows what it's about to do, so you can see who is being attacked (n asked for it):
 * 1. the tiles it can reach from where it now stands, tinted red, for about half a second,
 * 2. then the tile of whoever it targets flashes red three quick times (the whole area for an
 *    attack that hits an area, like the dragon's breath, a Fireball or a powder keg's blast),
 * 3. then the card opens.
 * A heal or other help on its own side shows the same way in green. The timings are in
 * src/config/attackPreview.ts.
 *
 * These are plain functions (no React, no timers): playback.ts puts the preview in the
 * playback's order, usePlayback.ts runs its clock, and BattleBoard.tsx tints the tiles.
 * Which tiles each kind of move reaches is worked out in previewReach.ts.
 *
 * What it previews is worked out from the fight scene the rules wrote down (scenes.ts): who
 * acted, its action words ("attacks", "casts Heal", "breathes fire") and who was affected.
 * The battle passed in must have everyone where the playback draws them at that moment
 * (see battleAsShown in playback.ts), since the rules have already moved every enemy.
 */
import { findUnit, type Battle } from '../../../battle/battleState'
import { tileKey, type Tile } from '../../../battle/grid'
import { shotTilesFrom } from '../../../battle/attacks/reach'
import { isSelfOnly, type FightScene, type SceneResult } from '../../../battle/scenes/scenes'
import type { BattleUnit } from '../../../battle/units'
import { PREVIEW_FLASH_COUNT, PREVIEW_FLASH_OFF_MS, PREVIEW_FLASH_ON_MS, PREVIEW_RANGE_MS } from '../../../config/attackPreview'
import { keysOf } from '../controls/battleTargets'
import { reachOf } from './previewReach'

/** What one preview shows: the tiles in reach, the tiles that flash, and whether it's green (help) or red (harm). */
export interface AttackPreview {
  /** Who is about to act. */
  actorId: string
  /** The tile key it stands on: it flashes with its targets, so you can see who is acting (n). */
  actorTile: string
  /** Tile keys (like "2,5") it can reach from where it stands. */
  range: Set<string>
  /** Tile keys that flash: whoever it targets, or the whole area an area attack covers. */
  targets: Set<string>
  /** True for a heal or other help on its own side: the preview is green instead of red. */
  friendly: boolean
}

/** A preview being played: which one, and the step it has got to (0 is the range alone, then flashes on and off). */
export interface PreviewPlay {
  preview: AttackPreview
  step: number
}

// ---------------------------------------------------------------------------
// What to preview
// ---------------------------------------------------------------------------

/**
 * The preview before a fight scene's card, or null when there's nothing to preview: only an
 * enemy acting on its turn gets one (not the party, not a counter attack made on your turn),
 * and not something it only did to itself (resting, regenerating, healing itself).
 */
export const previewOfScene = (battle: Battle, scene: FightScene): AttackPreview | null => {
  const actor = findUnit(battle, scene.actorId)
  if (!actor || actor.side !== 'enemy' || scene.action === 'counters' || isSelfOnly(scene)) return null
  const affected = affectedTiles(battle, scene)
  if (affected.length === 0) return null
  const { range, area } = reachOf(battle, actor, scene.action, affected)
  return { actorId: actor.id, actorTile: tileKey(actor.tile), range: keysOf(range), targets: keysOf(area ?? affected), friendly: isHelp(scene) }
}

/**
 * The preview before the parry arrow game: the enemy's melee reach and the hero about to parry.
 * Null when no parry is waiting (or either of them can't be found).
 */
export const previewOfParry = (battle: Battle): AttackPreview | null => {
  if (!battle.parry) return null
  const attacker = findUnit(battle, battle.parry.attackerId)
  const target = findUnit(battle, battle.parry.targetId)
  if (!attacker || !target) return null
  return { actorId: attacker.id, actorTile: tileKey(attacker.tile), range: keysOf(shotTilesFrom(battle.map, attacker, attacker.tile)), targets: keysOf([target.tile]), friendly: false }
}

/** The tiles of everyone the scene affected, apart from the one acting (a drainer's own healing isn't what it's about). */
const affectedTiles = (battle: Battle, scene: FightScene): Tile[] => {
  return scene.results
    .filter((result) => result.unitId !== scene.actorId)
    .map((result) => findUnit(battle, result.unitId))
    .filter((unit): unit is BattleUnit => unit !== undefined)
    .map((unit) => unit.tile)
}

/** The changes that help rather than hurt: a scene made only of these previews green. */
const HELP: ReadonlySet<SceneResult['change']> = new Set(['heal', 'shield', 'haste', 'determination', 'mpUp', 'divinityUp'])

/** True when everyone the scene affected (apart from the one acting) was helped. */
const isHelp = (scene: FightScene): boolean => {
  return scene.results.filter((result) => result.unitId !== scene.actorId).every((result) => HELP.has(result.change))
}

// ---------------------------------------------------------------------------
// When
// ---------------------------------------------------------------------------

/** The last step: step 0 is the range alone, then each flash is an "on" step and an "off" step. */
const LAST_STEP = 2 * PREVIEW_FLASH_COUNT

/** True on the preview's last step: once it's over the fight card opens. */
export const isLastPreviewStep = (step: number): boolean => {
  return step >= LAST_STEP
}

/** True on a step where the target's tile is lit (the odd steps: 1, 3, 5). */
const isFlashOn = (step: number): boolean => {
  return step % 2 === 1
}

/**
 * How long a step of the preview lasts: the range for PREVIEW_RANGE_MS, then each flash on and
 * off. None at all when the computer asks for less motion: then the preview is skipped.
 */
export const previewStepDelay = (step: number, reducedMotion: boolean): number => {
  if (reducedMotion) return 0
  if (step === 0) return PREVIEW_RANGE_MS
  return isFlashOn(step) ? PREVIEW_FLASH_ON_MS : PREVIEW_FLASH_OFF_MS
}

// ---------------------------------------------------------------------------
// How a tile looks
// ---------------------------------------------------------------------------

/**
 * The extra CSS class a tile gets while a preview plays (see board.css), or null: a lit target
 * flashes strong red (green for help), and so does the enemy acting, so you can see who it is. The rest of the range (the target too, between
 * flashes) has a red (or green) tint, a little stronger than your own move's range.
 */
export const previewTileClass = (play: PreviewPlay | null, tile: Tile): string | null => {
  if (!play) return null
  const key = tileKey(tile)
  const { actorTile, range, targets, friendly } = play.preview
  if (isFlashOn(play.step) && (targets.has(key) || key === actorTile)) return friendly ? 'tile-preview-flash-friendly' : 'tile-preview-flash'
  if (range.has(key) || targets.has(key)) return friendly ? 'tile-preview-range-friendly' : 'tile-preview-range'
  return null
}
