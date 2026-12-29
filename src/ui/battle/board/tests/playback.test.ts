import { describe, expect, it } from 'vitest'
import type { EnemyWalk } from '../../../../battle/scenes/enemyWalks'
import type { FightScene } from '../../../../battle/scenes/scenes'
import { testBattle, testEnemy } from '../../tests/fixtures'
import { afterPlaying, hasAppeared, isPlayingBack, nextToPlay, shownAtStart, unitAsPlayedBack, walkStepDelay, walkerFacing, type WalkPlay } from '../playback'

const scene = (id: number): FightScene => ({ id, actorId: 'e1', action: 'attacks', terrain: 'plains', results: [] })
const walk = (id: number, beforeScene: number, unitId = 'e1'): EnemyWalk => ({
  id,
  unitId,
  path: [{ x: 5, y: 1 }, { x: 4, y: 1 }, { x: 4, y: 2 }],
  startFacing: 'left',
  beforeScene,
})

describe('what plays next', () => {
  it('counts everything already there as shown when the page opens', () => {
    const battle = testBattle([], { scenes: [scene(1), scene(2)], nextSceneId: 3, walks: [walk(1, 1)] })
    const shown = shownAtStart(battle)
    expect(shown).toEqual({ scene: 2, walk: 1 })
    expect(nextToPlay(battle, shown)).toBeNull()
  })

  it("plays an enemy's walk before the attack it walked up to make", () => {
    // Enemy one walks then hits (scene 1); enemy two walks then hits (scene 2).
    const battle = testBattle([], { scenes: [scene(1), scene(2)], nextSceneId: 3, walks: [walk(1, 1), walk(2, 2, 'e2')] })
    const order: string[] = []
    let shown = { scene: 0, walk: 0 }
    for (let item = nextToPlay(battle, shown); item; item = nextToPlay(battle, shown)) {
      order.push(item.kind === 'walk' ? `walk ${item.walk.id}` : `scene ${item.scene.id}`)
      shown = afterPlaying(shown, item)
    }
    expect(order).toEqual(['walk 1', 'scene 1', 'walk 2', 'scene 2'])
  })

  it('plays a scene from before the walk first (a slime healing before it moves)', () => {
    const battle = testBattle([], { scenes: [scene(1)], nextSceneId: 2, walks: [walk(1, 2)] })
    expect(nextToPlay(battle, { scene: 0, walk: 0 })).toEqual({ kind: 'scene', scene: scene(1) })
  })

  it('works on a battle saved before walks were written down', () => {
    const battle = testBattle([], { scenes: [scene(1)], nextSceneId: 2 })
    expect(shownAtStart(battle)).toEqual({ scene: 1, walk: 0 })
  })
})

describe('an enemy walking tile by tile', () => {
  const play = (step: number): WalkPlay => ({ walk: walk(1, 1), step })

  it('waits one adventurer step on each tile, and nothing once it arrives', () => {
    expect(walkStepDelay(play(0), false)).toBe(130)
    expect(walkStepDelay(play(2), false)).toBe(0)
  })

  it('takes no time at all when the computer asks for less motion', () => {
    expect(walkStepDelay(play(0), true)).toBe(0)
  })

  it('turns left or right with each step, and keeps its facing on a step up or down', () => {
    const rightThenDown: WalkPlay = { walk: { ...walk(1, 1), path: [{ x: 1, y: 1 }, { x: 2, y: 1 }, { x: 2, y: 2 }] }, step: 0 }
    expect(walkerFacing(rightThenDown)).toBe('left')
    expect(walkerFacing({ ...rightThenDown, step: 1 })).toBe('right')
    expect(walkerFacing({ ...rightThenDown, step: 2 })).toBe('right')
  })
})

describe('where units are drawn while the enemy turn plays', () => {
  // The rules already moved the enemy to where it stopped, facing the hero it hit.
  const enemy = testEnemy({ id: 'e1', tile: { x: 4, y: 2 }, facing: 'right' })
  const battle = testBattle([enemy], { walks: [walk(1, 1)], nextSceneId: 2 })

  it('draws the walker partway along its walk', () => {
    const drawn = unitAsPlayedBack(battle, { scene: 0, walk: 0 }, { walk: walk(1, 1), step: 1 }, enemy)
    expect(drawn.tile).toEqual({ x: 4, y: 1 })
    expect(drawn.facing).toBe('left')
  })

  it('keeps an enemy whose walk is still to come where it started', () => {
    const drawn = unitAsPlayedBack(battle, { scene: 0, walk: 0 }, null, enemy)
    expect(drawn.tile).toEqual({ x: 5, y: 1 })
    expect(drawn.facing).toBe('left')
  })

  it('draws everyone as they are once their walk has played', () => {
    expect(unitAsPlayedBack(battle, { scene: 1, walk: 1 }, null, enemy)).toBe(enemy)
  })
})

describe('the end of the playback', () => {
  it('is still playing while a walk or a scene is left, and over once both have played', () => {
    const battle = testBattle([], { scenes: [scene(1)], nextSceneId: 2, walks: [walk(1, 1)] })
    expect(isPlayingBack(battle, { scene: 0, walk: 0 })).toBe(true)
    expect(isPlayingBack(battle, { scene: 0, walk: 1 })).toBe(true)
    expect(isPlayingBack(battle, { scene: 1, walk: 1 })).toBe(false)
  })
})

describe('a raised thrall showing up', () => {
  const thrall = testEnemy({ id: 'thrall-risen-1', appearsAfter: { walk: 2, scene: 3 } })

  it("stays hidden until the lich's walk and the scenes before the raise have played", () => {
    expect(hasAppeared({ scene: 3, walk: 1 }, thrall)).toBe(false)
    expect(hasAppeared({ scene: 2, walk: 2 }, thrall)).toBe(false)
    expect(hasAppeared({ scene: 3, walk: 2 }, thrall)).toBe(true)
  })

  it('always shows anyone who was never raised (and units saved before thralls were marked)', () => {
    expect(hasAppeared({ scene: 0, walk: 0 }, testEnemy())).toBe(true)
  })
})
