import { describe, expect, it } from 'vitest'
import { SeededDice } from '../../../core/random'
import { addSharedChoices, composeEvent, MAX_CHOICES } from '../composeEvent'
import { makeTestEvent, makeTestLocation } from './testStory'
import type { SharedRule, StoryChoice } from '../types'

const leaveIt: SharedRule = { id: 'leave_it', needs: ['discovery'], label: 'Leave it be', tags: ['leave'], chosen: ['You leave it.'] }
const slipPast: SharedRule = {
  id: 'slip_past',
  needs: ['obstacle', 'cover'],
  forbids: ['weather'],
  label: 'Slip through the {cover}',
  tags: ['sneaky'],
  chosen: ['{voters} slip through the {cover}.'],
}

describe('addSharedChoices', () => {
  const own: StoryChoice[] = [{ label: 'Fight', tags: ['brave'] }]

  it('adds a shared choice whose needed tags are in the scene', () => {
    const choices = addSharedChoices(own, ['discovery', 'road'], [leaveIt, slipPast])
    expect(choices.map((c) => c.label)).toEqual(['Fight', 'Leave it be'])
  })

  it('skips a shared choice when the event already has a choice with its first tag', () => {
    const sneaky: StoryChoice[] = [{ label: 'Creep by', tags: ['sneaky'] }]
    expect(addSharedChoices(sneaky, ['obstacle', 'cover'], [slipPast]).map((c) => c.label)).toEqual(['Creep by'])
  })

  it('stops adding at 4 choices', () => {
    const four: StoryChoice[] = [1, 2, 3, 4].map((n) => ({ label: `Choice ${n}`, tags: ['bold'] }))
    expect(addSharedChoices(four, ['discovery'], [leaveIt])).toHaveLength(MAX_CHOICES)
  })

  it('leaves out the shared fields (id, needs, forbids) from the added choice', () => {
    const [, added] = addSharedChoices(own, ['discovery'], [leaveIt])
    expect(added).toEqual({ label: 'Leave it be', tags: ['leave'], chosen: ['You leave it.'] })
  })
})

describe('composeEvent', () => {
  const forest = makeTestLocation({
    id: 'forest',
    tags: ['wild', 'trees', 'cover'],
    words: { spot: ['in a mossy clearing'], path: ['the forest path'], cover: ['ferns'] },
  })
  const piece = makeTestEvent({
    id: 'wolves',
    title: 'Wolves near {place}',
    text: 'Wolves circle {spot}.',
    tags: ['beast'],
    choices: [{ label: 'Fight', tags: ['brave'], chosen: ['You fight on {path}.'] }],
  })

  it('fills the location words and the given words in the title, text and choices', () => {
    const event = composeEvent(piece, forest, [slipPast], { place: 'Ashmoor' }, new SeededDice(1))
    expect(event.title).toBe('Wolves near Ashmoor')
    expect(event.text).toBe('Wolves circle in a mossy clearing.')
    expect(event.choices[0].chosen).toEqual(['You fight on the forest path.'])
    expect(event.choices[1].label).toBe('Slip through the ferns')
  })

  it('fills the setup line (what the party notices) and the aftermath line too', () => {
    const detailed = { ...piece, setup: 'Tracks lead {spot}.', aftermath: 'The road to {place} goes on.' }
    const event = composeEvent(detailed, forest, [], { place: 'Ashmoor' }, new SeededDice(1))
    expect(event.setup).toBe('Tracks lead in a mossy clearing.')
    expect(event.aftermath).toBe('The road to Ashmoor goes on.')
  })

  it('leaves the party blanks ({voters}) for when the choice is made', () => {
    const event = composeEvent(piece, forest, [slipPast], {}, new SeededDice(1))
    expect(event.choices[1].chosen).toEqual(['{voters} slip through the ferns.'])
  })

  it('remembers which piece, twin group and location it came from, and the scene tags', () => {
    const twin = { ...piece, id: 'wolves_b', twin: 'wolves' }
    const event = composeEvent(twin, forest, [], {}, new SeededDice(1))
    expect(event.piece).toBe('wolves_b')
    expect(event.group).toBe('wolves')
    expect(event.location).toBe('forest')
    expect([...event.sceneTags].sort()).toEqual(['beast', 'cover', 'obstacle', 'trees', 'wild'])
  })

  it('keeps the piece’s picture, so the quest screen can show it', () => {
    const event = composeEvent({ ...piece, image: 'wolves' }, forest, [], {}, new SeededDice(1))
    expect(event.image).toBe('wolves')
  })

  it('does not change the piece it was given', () => {
    composeEvent(piece, forest, [slipPast], { place: 'Ashmoor' }, new SeededDice(1))
    expect(piece.title).toBe('Wolves near {place}')
    expect(piece.choices).toHaveLength(1)
  })
})
