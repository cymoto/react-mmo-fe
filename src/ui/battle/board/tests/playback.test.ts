import { describe, expect, it } from 'vitest'
import type { EnemyWalk } from '../../../../battle/scenes/enemyWalks'
import type { FightScene } from '../../../../battle/scenes/scenes'
import type { Battle } from '../../../../battle/battleState'
import { testBattle, testEnemy, testUnit } from '../../tests/fixtures'
import { afterPlaying, hasAppeared, isPlayingBack, nextToPlay, previewKey, shownAtStart, unitAsPlayedBack, walkStepDelay, walkerFacing, type PlaybackShown, type WalkPlay } from '../playback'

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
    expect(shown).toEqual({ scene: 2, walk: 1, previewed: 2, parryPreviewed: null })
    expect(nextToPlay(battle, shown)).toBeNull()
  })

  it("plays an enemy's walk before the attack it walked up to make", () => {
    // Enemy one walks then hits (scene 1); enemy two walks then hits (scene 2).
    const battle = testBattle([], { scenes: [scene(1), scene(2)], nextSceneId: 3, walks: [walk(1, 1), walk(2, 2, 'e2')] })
    const order: string[] = []
    let shown = { scene: 0, walk: 0 }
    for (let item = nextToPlay(battle, shown); item; item = nextToPlay(battle, shown)) {
      if (item.kind === 'walk') order.push(`walk ${item.walk.id}`)
      if (item.kind === 'scene') order.push(`scene ${item.scene.id}`)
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
    expect(shownAtStart(battle)).toMatchObject({ scene: 1, walk: 0 })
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

describe("an enemy attack's preview, before its card", () => {
  const hero = testUnit({ id: 'a1', tile: { x: 3, y: 2 } })
  // The rules already walked the enemy up next to the hero; its walk is still to play.
  const enemy = testEnemy({ id: 'e1', tile: { x: 4, y: 2 } })
  const attack: FightScene = { id: 1, actorId: 'e1', action: 'attacks', terrain: 'plains', results: [{ unitId: 'a1', change: 'hit', amount: 3 }] }
  const walkUp: EnemyWalk = { id: 1, unitId: 'e1', path: [{ x: 6, y: 2 }, { x: 5, y: 2 }, { x: 4, y: 2 }], startFacing: 'left', beforeScene: 1 }
  const battle = testBattle([hero, enemy], { scenes: [attack], nextSceneId: 2, walks: [walkUp] })

  const playOrder = (from: Battle, start: PlaybackShown = { scene: 0, walk: 0 }): string[] => {
    const order: string[] = []
    let shown = start
    for (let item = nextToPlay(from, shown); item; item = nextToPlay(from, shown)) {
      order.push(item.kind === 'preview' ? `preview ${previewKey(item)}` : item.kind)
      shown = afterPlaying(shown, item)
    }
    return order
  }

  it('walks, then shows the range and flashes the target, then opens the card', () => {
    expect(playOrder(battle)).toEqual(['walk', 'preview scene-1', 'scene'])
  })

  it('shows the range from where the enemy stopped, not where it started', () => {
    const item = nextToPlay(battle, { scene: 0, walk: 1 })
    expect(item?.kind).toBe('preview')
    if (item?.kind !== 'preview') return
    expect(item.preview.range.has('3,2')).toBe(true)
    expect(item.preview.range.has('6,1')).toBe(false)
  })

  it('previews a waiting parry once the walk has played, then the parry card can open', () => {
    const parry = { attackerId: 'e1', targetId: 'a1', arrows: [], enemiesLeft: [], slow: false, shielded: false }
    const parrying = testBattle([hero, enemy], { walks: [walkUp], parry })
    expect(playOrder(parrying)).toEqual(['walk', 'preview parry-1-e1-a1-0'])
    expect(isPlayingBack(parrying, { scene: 0, walk: 1, parryPreviewed: '1-e1-a1-0' })).toBe(false)
  })

  it("doesn't replay a preview after a reload", () => {
    expect(nextToPlay(battle, shownAtStart(battle))).toBeNull()
    const parrying = testBattle([hero, enemy], { parry: { attackerId: 'e1', targetId: 'a1', arrows: [], enemiesLeft: [], slow: false, shielded: false } })
    expect(nextToPlay(parrying, shownAtStart(parrying))).toBeNull()
  })
})
