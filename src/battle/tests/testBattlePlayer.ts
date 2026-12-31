/**
 * A very simple player for tests: plays a quest's battle to the end through
 * applyAction. Each adventurer walks to a tile from where they can hit an
 * enemy and hits it, or walks toward the nearest enemy and waits.
 * Only test files use this.
 */
import { LOCAL_PLAYER } from '../../core/actions'
import { applyAction } from '../../core/applyAction'
import type { GameState } from '../../core/gameState'
import { livingUnits, moveTargets } from '../battleState'
import { distance, sameTile, type Tile } from '../grid'

/** Plays until the battle is won or lost (or 400 commands, so a broken test can't run forever). */
export const playBattle = (state: GameState): GameState => {
  let current = state
  for (let guard = 0; guard < 400 && current.activeQuest?.battle?.result === 'fighting'; guard++) {
    current = playOneAdventurer(current)
  }
  return current
}

/** One step of the battle: the next adventurer's go (or the parry answered, or the turn ended). */
export const playOneAdventurer = (state: GameState): GameState => {
  const quest = state.activeQuest!
  const battle = quest.battle!
  const unit = livingUnits(battle, 'party').find((u) => !u.acted)
  const send = (current: GameState, action: Record<string, unknown>) =>
    applyAction(current, { ...action, quest: quest.id, player: LOCAL_PLAYER } as never)
  // The parry arrow game is up: answer it (wrongly, so the hit lands) to carry on.
  if (battle.parry) return send(state, { type: 'answerParry', keys: [] })
  if (!unit) return send(state, { type: 'endTurn' })

  const enemies = livingUnits(battle, 'enemy')
  const tiles = [...moveTargets(battle, unit).values()].map((path) => path[path.length - 1])
  for (const tile of tiles) {
    const enemy = enemies.find((e) => distance(tile, e.tile) <= unit.attackRange)
    if (enemy) return endIfStillGoing(send(walk(state, send, unit.id, unit.tile, tile), { type: 'attackUnit', unit: unit.id, target: enemy.id }), send, unit.id)
  }
  const nearest = (tile: Tile) => Math.min(...enemies.map((e) => distance(tile, e.tile)))
  const closest = tiles.reduce((best, tile) => (nearest(tile) < nearest(best) ? tile : best))
  return send(walk(state, send, unit.id, unit.tile, closest), { type: 'waitUnit', unit: unit.id })
}

/**
 * A unique hero like Noelani keeps her go after a shot (her second shot and her Dash): this test
 * player just ends it with Wait once she's hit.
 */
const endIfStillGoing = (
  state: GameState,
  send: (state: GameState, action: Record<string, unknown>) => GameState,
  unit: string,
): GameState => {
  const battle = state.activeQuest?.battle
  const stillGoing = battle?.result === 'fighting' && !battle.parry && battle.units.some((u) => u.id === unit && u.uniqueHeroId && u.hp > 0 && !u.acted)
  return stillGoing ? send(state, { type: 'waitUnit', unit }) : state
}

const walk = (
  state: GameState,
  send: (state: GameState, action: Record<string, unknown>) => GameState,
  unit: string,
  from: Tile,
  to: Tile,
): GameState => {
  return sameTile(from, to) ? state : send(state, { type: 'moveUnit', unit, to })
}
