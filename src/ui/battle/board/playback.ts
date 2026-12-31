/**
 * Playing the enemy turn back on the board, as plain functions (usePlayback.ts runs the clock).
 *
 * The rules work out the whole enemy turn at once (see battle/turns/enemyPhase.ts) and write
 * down what happened: each fight scene (battle/scenes/scenes.ts) and each enemy walk
 * (battle/scenes/enemyWalks.ts), both numbered. The screen plays them one at a time, in the
 * order they happened: an enemy walks tile by tile, then its attack's card shows, then the next
 * enemy walks, and so on. It remembers the last scene and the last walk it played (`PlaybackShown`).
 *
 * While that goes on, the rules have already moved every enemy to where it stopped. So an enemy
 * whose walk hasn't played yet is drawn where it started, and the one walking is drawn on the
 * tile it has got to (see unitAsPlayedBack). A unit that rose mid-turn (a thrall the lich raised)
 * isn't drawn at all until the playback has got to the moment it rose (see hasAppeared).
 *
 * Just before an enemy's card opens, the board previews its attack (attackPreview.ts): its range,
 * then its target's tile flashing. That's a step of the playback of its own, so it plays in
 * order too: the walk, then the preview, then the card. A parry waiting on the arrow game gets
 * one as well, once everything before it has played.
 *
 * Until it has all played, End turn stays greyed out (see isPlayingBack).
 */
import type { Battle } from '../../../battle/battleState'
import { facingAfterMove, type Facing } from '../../../battle/board/facing'
import { walksOf, type EnemyWalk } from '../../../battle/scenes/enemyWalks'
import type { FightScene } from '../../../battle/scenes/scenes'
import type { BattleUnit } from '../../../battle/units'
import { STEP_MS } from '../../../config/battleTimings'
import { parryKey } from '../fightCard/fightCardLook'
import { previewOfParry, previewOfScene, type AttackPreview } from './attackPreview'

/** The number of the last fight scene and of the last walk the screen has played (0 for none yet). */
export interface PlaybackShown {
  scene: number
  walk: number
  /** The number of the last scene whose attack preview has played (left out: none yet). */
  previewed?: number
  /** The waiting parry whose preview has played, by its parryKey (left out: none yet). */
  parryPreviewed?: string | null
}

/** What a preview is for: the fight scene it comes before, or the parry waiting on the arrow game. */
export type PreviewOf = { kind: 'scene'; sceneId: number } | { kind: 'parry'; key: string }

/** The next thing to play: a fight scene's card, an enemy's walk, or an attack's preview before its card. */
export type PlaybackItem =
  | { kind: 'scene'; scene: FightScene }
  | { kind: 'walk'; walk: EnemyWalk }
  | { kind: 'preview'; preview: AttackPreview; of: PreviewOf }

/** A walk being played: which one, and the tile of its path the walker has got to (0 is where it started). */
export interface WalkPlay {
  walk: EnemyWalk
  step: number
}

/** When the page first opens, everything already written down counts as played, so a reload doesn't replay it. */
export const shownAtStart = (battle: Battle): PlaybackShown => {
  const scene = battle.nextSceneId - 1
  return { scene, walk: walksOf(battle).at(-1)?.id ?? 0, previewed: scene, parryPreviewed: battle.parry ? parryKey(battle) : null }
}

/**
 * The next thing to play, or null when everything has played. A walk goes first when it
 * happened before the next scene (it notes the scene that came after it, `beforeScene`).
 * A scene whose attack preview hasn't played yet gets its preview first, and once all of
 * that has played, a waiting parry gets its preview.
 */
export const nextToPlay = (battle: Battle, shown: PlaybackShown): PlaybackItem | null => {
  const walk = walksOf(battle).find((each) => each.id > shown.walk)
  const scene = battle.scenes.find((each) => each.id > shown.scene)
  if (walk && (!scene || walk.beforeScene <= scene.id)) return { kind: 'walk', walk }
  if (scene) return scenePreview(battle, shown, scene) ?? { kind: 'scene', scene }
  return parryPreview(battle, shown)
}

/** The preview before this scene's card, if it gets one and it hasn't played yet. */
const scenePreview = (battle: Battle, shown: PlaybackShown, scene: FightScene): PlaybackItem | null => {
  if (scene.id <= (shown.previewed ?? 0)) return null
  const preview = previewOfScene(battleAsShown(battle, shown), scene)
  return preview ? { kind: 'preview', preview, of: { kind: 'scene', sceneId: scene.id } } : null
}

/** The preview before a waiting parry's card, if one is waiting and its preview hasn't played yet. */
const parryPreview = (battle: Battle, shown: PlaybackShown): PlaybackItem | null => {
  if (!battle.parry) return null
  const key = parryKey(battle)
  if (key === shown.parryPreviewed) return null
  const preview = previewOfParry(battleAsShown(battle, shown))
  return preview ? { kind: 'preview', preview, of: { kind: 'parry', key } } : null
}

/** The battle with everyone where the board draws them right now (enemies whose walk is still to come where they started). */
const battleAsShown = (battle: Battle, shown: PlaybackShown): Battle => {
  return { ...battle, units: battle.units.map((unit) => unitAsPlayedBack(battle, shown, null, unit)) }
}

/** A name for a preview item ("scene-3", or "parry-" and the parry's key), so the clock can tell one preview from the next. */
export const previewKey = (item: Extract<PlaybackItem, { kind: 'preview' }>): string => {
  return item.of.kind === 'scene' ? `scene-${item.of.sceneId}` : `parry-${item.of.key}`
}

/** True while something written down is still to play (a walk or a scene card): the enemy turn is still showing. */
export const isPlayingBack = (battle: Battle, shown: PlaybackShown): boolean => {
  return nextToPlay(battle, shown) !== null
}

/**
 * True once the board should draw this unit: always, unless it rose mid-turn (`appearsAfter`,
 * a thrall the lich raised) and the playback hasn't yet played the walk and scene it rose after.
 */
export const hasAppeared = (shown: PlaybackShown, unit: BattleUnit): boolean => {
  const mark = unit.appearsAfter
  return !mark || (shown.walk >= mark.walk && shown.scene >= mark.scene)
}

/** What has played once `item` is done. */
export const afterPlaying = (shown: PlaybackShown, item: PlaybackItem): PlaybackShown => {
  if (item.kind === 'walk') return { ...shown, walk: item.walk.id }
  if (item.kind === 'scene') return { ...shown, scene: item.scene.id }
  return item.of.kind === 'scene' ? { ...shown, previewed: item.of.sceneId } : { ...shown, parryPreviewed: item.of.key }
}

/** True on the walk's last tile: the walker has arrived. */
export const hasArrived = (play: WalkPlay): boolean => {
  return play.step >= play.walk.path.length - 1
}

/**
 * How long to wait before the walker's next step: STEP_MS, the same as an adventurer's walk
 * (see walkSteps.ts). None once it has arrived (its attack shows at once), and none at all
 * when the computer asks for less motion: then the walk is over straight away, like a ship's glide.
 */
export const walkStepDelay = (play: WalkPlay, reducedMotion: boolean): number => {
  return reducedMotion || hasArrived(play) ? 0 : STEP_MS
}

/** The way the walker faces on the tile it has got to: it turns left or right with each step it took (see facing.ts). */
export const walkerFacing = (play: WalkPlay): Facing => {
  const { path, startFacing } = play.walk
  let facing = startFacing
  for (let step = 1; step <= play.step && step < path.length; step++) {
    facing = facingAfterMove(facing, path[step - 1], path[step])
  }
  return facing
}

/**
 * The unit as the board draws it while the enemy turn plays:
 * - the one walking, on the tile it has got to and facing the way it's going,
 * - an enemy whose walk is still to come, where it started and facing as it did then,
 * - anyone else (or everyone, once it has all played) just as the rules left them.
 */
export const unitAsPlayedBack = (battle: Battle, shown: PlaybackShown, play: WalkPlay | null, unit: BattleUnit): BattleUnit => {
  if (play && play.walk.unitId === unit.id) return { ...unit, tile: play.walk.path[play.step], facing: walkerFacing(play) }
  const toCome = walksOf(battle).find((walk) => walk.id > shown.walk && walk.unitId === unit.id)
  return toCome ? { ...unit, tile: toCome.path[0], facing: toCome.startFacing } : unit
}
