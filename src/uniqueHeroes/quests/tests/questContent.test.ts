/**
 * Checks every unique hero's quest as written (see questTypes.ts), so a typo in the story
 * data shows up here instead of in the game: a scene id that leads nowhere, an unknown
 * speaker or enemy kind, an empty scene, or a scene the story can never reach.
 */
import { describe, expect, it } from 'vitest'
import { isEnemyKind } from '../../../config/enemies'
import { nextScenesOf } from '../questScenes'
import { UNIQUE_QUESTS } from '../questBook'
import type { UniqueQuest } from '../questTypes'

/** Every scene id reachable from the quest's start. */
const reachableScenes = (quest: UniqueQuest): Set<string> => {
  const seen = new Set<string>()
  const toVisit = [quest.start]
  while (toVisit.length > 0) {
    const id = toVisit.pop()!
    if (seen.has(id) || !quest.scenes[id]) continue
    seen.add(id)
    for (const next of nextScenesOf(quest.scenes[id])) if (next !== null) toVisit.push(next)
  }
  return seen
}

describe.each(Object.values(UNIQUE_QUESTS))('the quest $id', (quest) => {
  it('starts at a scene it has', () => {
    expect(quest.scenes[quest.start]).toBeDefined()
  })

  it('only leads to scenes it has (or to the end)', () => {
    for (const scene of Object.values(quest.scenes)) {
      for (const next of nextScenesOf(scene)) if (next !== null) expect(Object.keys(quest.scenes)).toContain(next)
    }
  })

  it('can reach every scene, and some way through it ends the quest', () => {
    const reachable = reachableScenes(quest)
    expect([...reachable].sort()).toEqual(Object.keys(quest.scenes).sort())
    expect(Object.values(quest.scenes).some((scene) => nextScenesOf(scene).includes(null))).toBe(true)
  })

  it('has lines from the narrator, you or its cast only, and no empty scenes', () => {
    for (const scene of Object.values(quest.scenes)) {
      if (scene.kind === 'dialogue') {
        expect(scene.lines.length).toBeGreaterThan(0)
        for (const line of scene.lines) expect(['narrator', 'you', ...Object.keys(quest.cast)]).toContain(line.speaker)
      }
      if (scene.kind === 'event') expect(scene.text.length).toBeGreaterThan(0)
      if (scene.kind !== 'battle' && scene.choices) for (const choice of scene.choices) expect(choice.label).not.toBe('')
    }
  })

  it('fights only known enemy kinds, at least one each battle', () => {
    for (const scene of Object.values(quest.scenes)) {
      if (scene.kind !== 'battle') continue
      expect(scene.enemies.length).toBeGreaterThan(0)
      for (const enemy of scene.enemies) expect(isEnemyKind(enemy.kind)).toBe(true)
    }
  })
})
