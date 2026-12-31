import { describe, expect, it } from 'vitest'
import { UNIQUE_HEROES } from '../../../../config/uniqueHeroes'
import { ENEMIES } from '../../../../config/enemies'
import { playerHero } from '../../../../heroes/playerCharacter'
import { UNIQUE_QUESTS } from '../../../../uniqueHeroes/quests/questBook'
import type { BattleScene, EventScene, UniqueQuest } from '../../../../uniqueHeroes/quests/questTypes'
import {
  abilityLines,
  gearLevelRows,
  goOnInPreview,
  previewSampleState,
  previewScene,
  previewSceneIds,
  questPickerLabel,
  questsOfHero,
  sceneCardLine,
  startPreview,
} from '../uniqueHeroPreview'
import { NOELANI_PISTOLS, NOELANI_DASH, PENELOPE_CLUB, VAIRESS_FISTS } from '../../../../uniqueHeroes/tests/heroKits'
import { FAE_TALENTS } from '../../../../config/faeTalents'

const FIGHT: BattleScene = { kind: 'battle', foe: 'the gang', enemies: [{ kind: 'bandit' }, { kind: 'bandit', name: 'Big Bob' }], next: 'end' }
const CLIMB: EventScene = { kind: 'event', title: 'The climb', text: ['Up we go.'], next: 'end' }

/** A small made-up quest with every kind of scene, so the tests don't hang on Noelani's story words. */
const STORY: UniqueQuest = {
  ...UNIQUE_QUESTS['noelani-1'],
  start: 'talk',
  scenes: {
    fight: FIGHT,
    talk: {
      kind: 'dialogue',
      lines: [{ speaker: 'narrator', text: 'Hi.' }],
      choices: [
        { label: 'Fight', next: 'fight' },
        { label: 'Climb', next: 'climb', effects: { hp: -3, rewardCopper: -100 }, result: ['Ouch.'] },
      ],
    },
    climb: CLIMB,
    end: { kind: 'dialogue', lines: [{ speaker: 'narrator', text: 'Bye.' }], next: null },
  },
}

describe('the unique hero dialogue preview', () => {
  it('lists the quest’s scenes with the start scene first', () => {
    expect(previewSceneIds(STORY)).toEqual(['talk', 'fight', 'climb', 'end'])
  })

  it('starts at the quest’s start scene, or at any scene picked, with no notes', () => {
    expect(startPreview(STORY)).toEqual({ sceneId: 'talk', notes: [] })
    expect(startPreview(STORY, 'climb')).toEqual({ sceneId: 'climb', notes: [] })
    expect(previewScene(STORY, startPreview(STORY))).toBe(STORY.scenes.talk)
  })

  it('follows a picked choice to its scene, with what the choice did as notes', () => {
    expect(goOnInPreview(STORY, startPreview(STORY), 0)).toEqual({ sceneId: 'fight', notes: [] })
    const climbed = goOnInPreview(STORY, startPreview(STORY), 1)
    expect(climbed.sceneId).toBe('climb')
    expect(climbed.notes[0]).toBe('Ouch.')
    expect(climbed.notes).toContain('Everyone loses 3 HP.')
    expect(climbed.notes.some((note) => note.startsWith('The reward drops by'))).toBe(true)
  })

  it('follows a checked choice as passed, or (asked to) as failed, with the check’s line first', () => {
    const sneak = { label: 'Sneak', next: 'fight', result: ['Unseen.'], check: { stat: 'agility' as const, need: 5, fail: { next: 'climb', effects: { hp: -2 }, result: ['Spotted.'] } } }
    const story = { ...STORY, scenes: { ...STORY.scenes, [STORY.start]: { kind: 'event' as const, title: 'Wall', text: ['A wall.'], choices: [sneak] } } }
    expect(goOnInPreview(story, startPreview(story), 0)).toEqual({ sceneId: 'fight', notes: ['Agility check passed.', 'Unseen.'] })
    expect(goOnInPreview(story, startPreview(story), 0, true)).toEqual({ sceneId: 'climb', notes: ['Agility check failed.', 'Spotted.', 'Everyone loses 2 HP.'] })
  })

  it('stays put when the scene has choices and none is picked (or a made-up one is)', () => {
    const start = startPreview(STORY)
    expect(goOnInPreview(STORY, start)).toBe(start)
    expect(goOnInPreview(STORY, start, 7)).toBe(start)
  })

  it('goes on to the next scene from an event, and from a battle as if it was won', () => {
    expect(goOnInPreview(STORY, startPreview(STORY, 'climb'))).toEqual({ sceneId: 'end', notes: [] })
    expect(goOnInPreview(STORY, startPreview(STORY, 'fight'))).toEqual({ sceneId: 'end', notes: [] })
  })

  it('ends (no scene) where the story leads nowhere, and stays ended', () => {
    const ended = goOnInPreview(STORY, startPreview(STORY, 'end'))
    expect(ended).toEqual({ sceneId: null, notes: [] })
    expect(previewScene(STORY, ended)).toBeUndefined()
    expect(goOnInPreview(STORY, ended)).toEqual(ended)
  })

  it('sums up a battle and an event in one line', () => {
    expect(sceneCardLine(FIGHT)).toBe(`Battle: the gang (${ENEMIES.bandit.name}, Big Bob)`)
    expect(sceneCardLine(CLIMB)).toBe('Event: The climb')
  })

  it('finds every quest of the hero’s chain from the quest files, in step order, with no list to keep', () => {
    expect(questsOfHero('noelani').map((quest) => quest.id)).toEqual(Object.values(UNIQUE_QUESTS).filter((quest) => quest.heroId === 'noelani').sort((a, b) => a.step - b.step).map((quest) => quest.id))
    // A second quest in the book shows up in the picker by itself, after the first.
    const book = { second: { ...STORY, id: 'second', step: 2 }, first: { ...STORY, id: 'first', step: 1 } }
    expect(questsOfHero('noelani', book).map((quest) => quest.id)).toEqual(['first', 'second'])
  })

  it('labels each quest in the picker by its step, name and id', () => {
    expect(questPickerLabel({ ...STORY, id: 'noelani-2', step: 2, name: 'the long road' })).toBe('2. the long road (noelani-2)')
  })

  it('makes a throwaway game with a sample character of your own and the unique hero on the roster', () => {
    const state = previewSampleState('noelani')
    expect(playerHero(state)?.name).toBeTruthy()
    expect(state.adventurers.some((adventurer) => adventurer.uniqueHeroId === 'noelani')).toBe(true)
  })
})

describe('the unique hero’s gear and abilities for the preview', () => {
  it('shows every gear level with its price (level 1 free) and better numbers each level', () => {
    const rows = gearLevelRows('noelani')
    expect(rows.map((row) => row.level)).toEqual([1, 2, 3, 4, 5])
    expect(rows.map((row) => row.price)).toEqual(UNIQUE_HEROES.noelani.gearLevels.map((level) => level.price))
    expect(rows[0].weapon.name).toBe('Twin pistols (level 1)')
    expect(rows[4].armor.name).toContain('(level 5)')
    expect(rows[0].weapon.detail).not.toBe(rows[4].weapon.detail)
  })

  it('tells the twin pistols and Dash in plain words from the config', () => {
    const pistols = NOELANI_PISTOLS
    const dash = NOELANI_DASH
    const [pistolLine, dashLine] = abilityLines('noelani')
    expect(pistolLine).toContain(`${pistols.range} tiles`)
    expect(pistolLine).toContain(`${pistols.shotsPerTurn} shots a turn`)
    expect(pistolLine).toContain(`${pistols.musketDamageTimes}x`)
    expect(pistolLine).toContain('gunpowder')
    expect(dashLine).toContain(`${dash.maxTiles} tiles`)
    expect(dashLine.toLowerCase()).toContain(`once every ${dash.cooldownTurns} turns`)
    // Bodyguard is Penelope's alone.
    expect(abilityLines('noelani').some((line) => line.startsWith('Bodyguard'))).toBe(false)
  })

  it('tells Penelope’s club, her slow walk and Bodyguard in plain words from the config', () => {
    const [clubLine, moveLine, guardLine, ...rest] = abilityLines('penelope')
    expect(clubLine).toContain(PENELOPE_CLUB.name)
    expect(clubLine).toContain(`+${PENELOPE_CLUB.attackBonus}`)
    expect(clubLine).toContain('Strength')
    expect(clubLine).toContain('10%')
    expect(clubLine).toContain('can’t parry')
    expect(moveLine).toContain('1 tile less')
    expect(guardLine.startsWith('Bodyguard:')).toBe(true)
    expect(guardLine).toContain('next to her')
    expect(guardLine).toContain('until the start of your next turn')
    expect(guardLine).toContain('instead of attacking')
    expect(rest).toEqual([])
  })

  it('tells Vairess’s punch, flying and Fae talents in plain words from the config', () => {
    const lines = abilityLines('vairess')
    const [punchLine, flyLine, ...talentLines] = lines
    expect(punchLine).toContain(VAIRESS_FISTS.name)
    expect(punchLine).toContain(`${VAIRESS_FISTS.lungeTiles} tiles`)
    expect(punchLine).toContain(`+${VAIRESS_FISTS.attackBonus}`)
    expect(punchLine).toContain('Agility')
    expect(flyLine.toLowerCase()).toContain('flies')
    expect(talentLines.join(' ')).toContain('one Fae talent')
    for (const talent of Object.values(FAE_TALENTS)) {
      expect(talentLines.some((line) => line.startsWith(`${talent.name}:`) && line.includes(`${talent.cooldownTurns} turns`))).toBe(true)
    }
    expect(lines.join(' ')).not.toContain('Dash')
  })
})
