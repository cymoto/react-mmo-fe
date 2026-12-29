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
 * Until it has all played, End turn stays greyed out (see isPlayingBack).
 */
import type { Battle } from '../../../battle/battleState'
import { facingAfterMove, type Facing } from '../../../battle/board/facing'
import { walksOf, type EnemyWalk } from '../../../battle/scenes/enemyWalks'
import type { FightScene } from '../../../battle/scenes/scenes'
import type { BattleUnit } from '../../../battle/units'
import { STEP_MS } from '../controls/walkSteps'

/** The number of the last fight scene and of the last walk the screen has played (0 for none yet). */
export interface PlaybackShown {
  scene: number
  walk: number
}

/** The next thing to play: a fight scene's card, or an enemy's walk. */
export type PlaybackItem = { kind: 'scene'; scene: FightScene } | { kind: 'walk'; walk: EnemyWalk }

/** A walk being played: which one, and the tile of its path the walker has got to (0 is where it started). */
export interface WalkPlay {
  walk: EnemyWalk
  step: number
}

/** When the page first opens, everything already written down counts as played, so a reload doesn't replay it. */
export const shownAtStart = (battle: Battle): PlaybackShown => {
  return { scene: battle.nextSceneId - 1, walk: walksOf(battle).at(-1)?.id ?? 0 }
}

/**
 * The next thing to play, or null when everything has played. A walk goes first when it
 * happened before the next scene (it notes the scene that came after it, `beforeScene`).
 */
export const nextToPlay = (battle: Battle, shown: PlaybackShown): PlaybackItem | null => {
  const walk = walksOf(battle).find((each) => each.id > shown.walk)
  const scene = battle.scenes.find((each) => each.id > shown.scene)
  if (walk && (!scene || walk.beforeScene <= scene.id)) return { kind: 'walk', walk }
  return scene ? { kind: 'scene', scene } : null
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
  return item.kind === 'walk' ? { ...shown, walk: item.walk.id } : { ...shown, scene: item.scene.id }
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
