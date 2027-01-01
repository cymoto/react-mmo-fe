/**
 * The real expedition content in events.json: a haul event for every resource, the eight sites,
 * and a whole trip for each resource played with the real library, start to finish.
 */
import { describe, expect, it } from 'vitest'
import { LOCAL_PLAYER } from '../../../core/actions'
import type { GameState } from '../../../core/gameState'
import { playBattle } from '../../../battle/tests/testBattlePlayer'
import { RESOURCE_KINDS } from '../../../map/resources'
import { STORY } from '../../story/library'
import { continueOn, mira, pickAt, youWith } from '../../tests/testQuest'
import { startExpedition } from '../expeditionStart'
import { haulStopEvents } from '../expeditionEvents'

/** One step of a trip: play the fight, pick the first choice, or press Continue. */
const stepOn = (state: GameState): GameState => {
  const trip = state.activeQuest!
  if (trip.battle?.result === 'fighting') return playBattle(state)
  if (trip.outcome === null) return pickAt(state, 0)
  return continueOn(state, STORY)
}

describe('the real expedition events', () => {
  it('have a haul event for every resource', () => {
    for (const resource of RESOURCE_KINDS) expect(haulStopEvents(STORY, resource).length, resource).toBeGreaterThan(0)
  })

  it('have the eight sites', () => {
    expect(STORY.events.filter((event) => event.site).map((event) => event.id)).toEqual([
      'expedition_cave',
      'expedition_old_mine',
      'expedition_ruined_tower',
      'expedition_flooded_crypt',
      'expedition_abandoned_camp',
      'expedition_watched_pass',
      'shipwreck',
      'web_hollow',
    ])
  })

  it.each([...RESOURCE_KINDS])('play a whole %s trip to the end', (resource) => {
    let state = startExpedition(youWith([mira], STORY), { type: 'startExpedition', resource, party: [mira.id], player: LOCAL_PLAYER }, STORY)
    const stops = state.activeQuest!.stops
    const lastEvents: string[] = []
    for (let guard = 0; guard < 60 && state.activeQuest; guard++) {
      if (state.activeQuest.stopsDone === stops - 1) lastEvents.push(state.activeQuest.event.piece)
      state = stepOn(state)
    }
    expect(state.activeQuest).toBeNull()
    if (state.questResult!.cameHome) {
      expect(state.questResult!.expeditionHaul!.resource).toBe(resource)
      // The last stop was this resource's haul event.
      expect(STORY.events.find((event) => event.id === lastEvents[0])!.haulFor).toBe(resource)
    }
  })
})
