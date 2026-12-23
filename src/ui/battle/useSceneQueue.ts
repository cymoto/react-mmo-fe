/**
 * useSceneQueue: plays each new fight scene once, one after another.
 *
 * The battle keeps its newest fight scenes, numbered (see battle/scenes.ts).
 * This remembers the last number shown and gives back the next scene to
 * show, or null when there's nothing new. When the page first opens it
 * counts every scene already there as shown, so a reload doesn't replay them.
 */
import { useEffect, useState } from 'react'
import type { Battle } from '../../battle/battleState'
import type { FightScene } from '../../battle/scenes'
import { useFightTime } from '../settings'
import { SCENE_MS } from './fightTimings'

export function useSceneQueue(battle: Battle): FightScene | null {
  const [lastShown, setLastShown] = useState(() => battle.nextSceneId - 1)
  const next = battle.scenes.find((scene) => scene.id > lastShown) ?? null
  // Each card stays up for SCENE_MS, longer or shorter with the fight speed setting.
  const showFor = SCENE_MS * useFightTime()

  // Depends on the scene's number (not the object), so the clock doesn't restart when the battle changes.
  const nextId = next?.id ?? null
  useEffect(() => {
    if (nextId === null) return
    const timer = setTimeout(() => setLastShown(nextId), showFor)
    return () => clearTimeout(timer)
  }, [nextId, showFor])

  return next
}
