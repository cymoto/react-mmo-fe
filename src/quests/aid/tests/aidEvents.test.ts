import { describe, expect, it } from 'vitest'
import { STORY } from '../../story/library'
import { makeTestEvent } from '../../story/tests/testStory'
import { isAidEvent } from '../aidEvents'

describe('isAidEvent', () => {
  it('takes an event that suits any quest', () => {
    expect(isAidEvent(makeTestEvent())).toBe(true)
    expect(isAidEvent(makeTestEvent({ bosses: ['any'] }))).toBe(true)
  })

  it('leaves out an event for some bosses, about a villain’s minions, or that names the villain', () => {
    expect(isAidEvent(makeTestEvent({ bosses: ['dragon'] }))).toBe(false)
    expect(isAidEvent(makeTestEvent({ family: 'skeletons' }))).toBe(false)
    expect(isAidEvent(makeTestEvent({ text: '{villain} watches from afar.' }))).toBe(false)
    expect(isAidEvent(makeTestEvent({ choices: [{ label: 'Run', tags: [], chosen: ['{villain} laughs.'] }] }))).toBe(false)
  })

  it('finds a few of the real events for aid quests', () => {
    expect(STORY.events.filter(isAidEvent).length).toBeGreaterThanOrEqual(5)
  })
})
