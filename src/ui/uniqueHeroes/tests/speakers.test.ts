import { describe, expect, it } from 'vitest'
import { rook } from '../../../quests/tests/testQuest'
import { newUniqueAdventurer } from '../../../uniqueHeroes/uniqueHeroes'
import { readyGame, TEST_QUEST } from '../../../uniqueHeroes/quests/tests/testUniqueQuest'
import { fillYou, speakerOf, uniqueHeroPortraitSrc } from '../speakers'

describe('speakerOf', () => {
  const state = { ...readyGame(), adventurers: [...readyGame().adventurers, newUniqueAdventurer('noelani')] }

  it('gives the narrator no name and no portrait', () => {
    expect(speakerOf({ speaker: 'narrator', text: '' }, TEST_QUEST, state)).toEqual({ name: null, portrait: null, side: 'left' })
  })

  it('gives you your own character’s name and round portrait', () => {
    expect(speakerOf({ speaker: 'you', side: 'right', text: '' }, TEST_QUEST, state)).toEqual({ name: rook.name, portrait: { kind: 'hero', adventurer: rook }, side: 'right' })
  })

  it('gives a unique hero their name and dialogue portrait picture, with their hero for a fallback', () => {
    const speaker = speakerOf({ speaker: 'noelani', text: '' }, TEST_QUEST, state)
    expect(speaker.name).toBe('Noelani')
    expect(speaker.portrait).toEqual({ kind: 'picture', src: uniqueHeroPortraitSrc('noelani'), hero: state.adventurers.find((a) => a.id === 'noelani') })
  })

  it('lets a unique hero speak with no cast entry, and a quest with no cast at all', () => {
    const noCast = { ...TEST_QUEST, cast: undefined }
    const speaker = speakerOf({ speaker: 'noelani', side: 'right', text: '' }, noCast, state)
    expect(speaker.name).toBe('Noelani')
    expect(speaker.portrait).toEqual({ kind: 'picture', src: uniqueHeroPortraitSrc('noelani'), hero: state.adventurers.find((a) => a.id === 'noelani') })
    expect(speakerOf({ speaker: 'bob', text: '' }, noCast, state)).toEqual({ name: 'bob', portrait: null, side: 'left' })
  })

  it('gives anyone else in the cast their name, and their picture if they have one', () => {
    expect(speakerOf({ speaker: 'bob', side: 'right', text: '' }, TEST_QUEST, state)).toEqual({ name: 'Bob', portrait: null, side: 'right' })
  })
})

describe('fillYou', () => {
  it('puts your own character’s name in for {you}', () => {
    expect(fillYou('Hi, {you}. Bye, {you}.', readyGame())).toBe(`Hi, ${rook.name}. Bye, ${rook.name}.`)
  })
})

describe('uniqueHeroPortraitSrc', () => {
  it('is the hero’s dialogue portrait under public/art/portraits/', () => {
    expect(uniqueHeroPortraitSrc('noelani')).toBe('/art/portraits/noelani.png')
  })
})
