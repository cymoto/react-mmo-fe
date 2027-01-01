/**
 * The quest data check (questCheck.ts): every mistake a writer can make in a quest file gets a
 * clear message naming the quest and the scene, so `npm test` says exactly what to fix.
 * Each test breaks one small made-up quest in one way and looks for that one message.
 */
import { describe, expect, it } from 'vitest'
import { bookProblems, chainProblems, questProblems, type KnownNames } from '../questCheck'
import type { Scene, UniqueQuest } from '../questTypes'

/** What the made-up quests may use: one hero, two enemy kinds, one event picture, one portrait file. */
const KNOWN: KnownNames = {
  heroIds: ['noelani'],
  isEnemyKind: (kind) => kind === 'bandit' || kind === 'bandit_archer',
  hasEventImage: (name) => name === 'rockslide',
  hasPublicFile: (path) => path === '/art/portraits/bob.png',
}

/** A small quest with nothing wrong: hello -> (fight | climb -> fight) -> bye -> won. */
const goodQuest = (): UniqueQuest => ({
  id: 'noelani-1',
  heroId: 'noelani',
  step: 1,
  name: 'the test trail',
  blurb: 'A test.',
  place: 'Testford',
  reward: { copper: 100, experience: 10 },
  challengeRating: 1,
  seed: 1,
  cast: { bob: { name: 'Bob', portrait: '/art/portraits/bob.png' } },
  start: 'hello',
  scenes: {
    hello: {
      kind: 'dialogue',
      lines: [
        { speaker: 'noelani', text: 'Hi, {you}.' },
        { speaker: 'you', side: 'right', text: 'Hi.' },
      ],
      choices: [
        { label: 'Fight', next: 'fight' },
        { label: 'Climb', next: 'climb' },
      ],
    },
    climb: { kind: 'event', title: 'A cliff', text: ['It is tall.'], image: 'rockslide', next: 'fight' },
    fight: { kind: 'battle', foe: 'Bob’s gang', enemies: [{ kind: 'bandit' }], next: 'bye' },
    bye: { kind: 'dialogue', lines: [{ speaker: 'bob', side: 'right', text: 'You win.' }], next: null },
  },
})

/** The good quest with one scene swapped for another. */
const withScene = (id: string, scene: Scene): UniqueQuest => {
  const quest = goodQuest()
  return { ...quest, scenes: { ...quest.scenes, [id]: scene } }
}

describe('questProblems', () => {
  it('finds nothing wrong with a good quest', () => {
    expect(questProblems(goodQuest(), KNOWN)).toEqual([])
  })

  it('names a start scene the quest doesn’t have', () => {
    expect(questProblems({ ...goodQuest(), start: 'helo' }, KNOWN)).toContain('Quest "noelani-1": its start scene "helo" (did you mean "hello"?) isn’t one of its scenes (hello, climb, fight, bye).')
  })

  it('names a branch that points at a missing scene', () => {
    const quest = withScene('climb', { kind: 'event', title: 'A cliff', text: ['Up.'], next: 'fihgt' })
    expect(questProblems(quest, KNOWN)).toContain('Quest "noelani-1", scene "climb": it leads to "fihgt" (did you mean "fight"?), which isn’t one of the quest’s scenes (hello, climb, fight, bye).')
  })

  it('names a choice that points at a missing scene, by its number', () => {
    const quest = withScene('hello', { kind: 'dialogue', lines: [{ speaker: 'you', text: 'Hi.' }], choices: [{ label: 'Go', next: 'nowhere' }] })
    expect(questProblems(quest, KNOWN)).toContain('Quest "noelani-1", scene "hello": choice 1 ("Go") leads to "nowhere", which isn’t one of the quest’s scenes (hello, climb, fight, bye).')
  })

  it('names a checked choice whose fail way points at a missing scene', () => {
    const check = { stat: 'agility' as const, need: 5, fail: { next: 'nowhere' } }
    const quest = withScene('hello', { kind: 'dialogue', lines: [{ speaker: 'you', text: 'Hi.' }], choices: [{ label: 'Sneak', next: 'fight', check }] })
    expect(questProblems(quest, KNOWN)).toContain('Quest "noelani-1", scene "hello": choice 1 ("Sneak") leads to "nowhere" when its Agility check fails, which isn’t one of the quest’s scenes (hello, climb, fight, bye).')
  })

  it('counts a checked choice’s fail scene as played (it isn’t "nothing leads to it")', () => {
    const check = { stat: 'agility' as const, need: 5, fail: { next: 'climb' } }
    const quest = withScene('hello', { kind: 'dialogue', lines: [{ speaker: 'you', text: 'Hi.' }], choices: [{ label: 'Sneak', next: 'fight', check }] })
    expect(questProblems(quest, KNOWN)).toEqual([])
  })

  it('names a scene nothing leads to', () => {
    const quest = withScene('lost', { kind: 'event', title: 'Lost', text: ['Nobody comes here.'], next: null })
    expect(questProblems(quest, KNOWN)).toContain('Quest "noelani-1", scene "lost": nothing leads to it, so it can never be played.')
  })

  it('names a scene with no way out (it only loops back, never reaching the end)', () => {
    const quest = withScene('bye', { kind: 'dialogue', lines: [{ speaker: 'bob', text: 'Again!' }], next: 'fight' })
    expect(questProblems(quest, KNOWN)).toContain('Quest "noelani-1", scene "bye": there’s no way out of it to the end of the quest (it only loops back).')
  })

  it('names an empty choices list', () => {
    const quest = withScene('bye', { kind: 'dialogue', lines: [{ speaker: 'bob', text: 'Bye.' }], choices: [] })
    expect(questProblems(quest, KNOWN)).toContain('Quest "noelani-1", scene "bye": its choices list is empty. Add a choice, or take out "choices" and use "next".')
  })

  it('names an unknown speaker, and says who can speak', () => {
    const quest = withScene('bye', { kind: 'dialogue', lines: [{ speaker: 'bobb', text: 'Bye.' }], next: null })
    expect(questProblems(quest, KNOWN)).toContain(
      'Quest "noelani-1", scene "bye": line 1’s speaker "bobb" (did you mean "bob"?) isn’t known. Use narrator, you, a unique hero (noelani) or someone in the quest’s cast (bob).',
    )
  })

  it('names an unknown portrait side', () => {
    const line = { speaker: 'bob', side: 'middle', text: 'Bye.' } as unknown as { speaker: string; text: string }
    const quest = withScene('bye', { kind: 'dialogue', lines: [line], next: null })
    expect(questProblems(quest, KNOWN)).toContain('Quest "noelani-1", scene "bye": line 1’s side "middle" isn’t left or right.')
  })

  it('names an empty line, and a dialogue with no lines', () => {
    const blank = withScene('bye', { kind: 'dialogue', lines: [{ speaker: 'bob', text: '  ' }], next: null })
    expect(questProblems(blank, KNOWN)).toContain('Quest "noelani-1", scene "bye": line 1 has no words.')
    const none = withScene('bye', { kind: 'dialogue', lines: [], next: null })
    expect(questProblems(none, KNOWN)).toContain('Quest "noelani-1", scene "bye": it has no lines.')
  })

  it('names a choice with no text', () => {
    const quest = withScene('hello', { kind: 'dialogue', lines: [{ speaker: 'you', text: 'Hi.' }], choices: [{ label: '', next: 'fight' }, { label: 'Climb', next: 'climb' }] })
    expect(questProblems(quest, KNOWN)).toContain('Quest "noelani-1", scene "hello": choice 1 has no words on its button.')
  })

  it('names an event with no title or no story, and a picture that isn’t there', () => {
    const quest = withScene('climb', { kind: 'event', title: '', text: [], image: 'rockslid', next: 'fight' })
    const problems = questProblems(quest, KNOWN)
    expect(problems).toContain('Quest "noelani-1", scene "climb": the event has no title.')
    expect(problems).toContain('Quest "noelani-1", scene "climb": the event has no story text.')
    expect(problems).toContain('Quest "noelani-1", scene "climb": the picture "rockslid" isn’t in public/art/events/.')
  })

  it('names an unknown enemy kind in a set battle, and a battle with no enemies', () => {
    const unknown = withScene('fight', { kind: 'battle', foe: 'them', enemies: [{ kind: 'bandit' }, { kind: 'bandti' }], next: 'bye' })
    expect(questProblems(unknown, KNOWN)).toContain('Quest "noelani-1", scene "fight": enemy 2’s kind "bandti" isn’t in src/config/enemies.ts.')
    const empty = withScene('fight', { kind: 'battle', foe: 'them', enemies: [], next: 'bye' })
    expect(questProblems(empty, KNOWN)).toContain('Quest "noelani-1", scene "fight": the battle has no enemies.')
  })

  it('names an unknown hero, and a cast portrait that isn’t there', () => {
    const quest = { ...goodQuest(), heroId: 'zed', cast: { bob: { name: 'Bob', portrait: '/art/portraits/bobb.png' } } } as unknown as UniqueQuest
    const problems = questProblems(quest, KNOWN)
    expect(problems).toContain('Quest "noelani-1": its hero "zed" isn’t in src/config/uniqueHeroes.ts (allowed: noelani).')
    expect(problems).toContain('Quest "noelani-1": cast member "bob"’s portrait "/art/portraits/bobb.png" isn’t in public/.')
  })
})

describe('chainProblems', () => {
  const quest = (id: string, step: number): UniqueQuest => ({ ...goodQuest(), id, step })

  it('finds nothing wrong with a chain stepping 1, 2, 3', () => {
    expect(chainProblems([quest('a', 1), quest('b', 2), quest('c', 3)], ['noelani'])).toEqual([])
  })

  it('names a gap in a hero’s chain', () => {
    expect(chainProblems([quest('a', 1), quest('c', 3)], ['noelani'])).toContain(
      'Hero "noelani": no quest has step 2 (the steps are 1, 3). Add one, or number them 1, 2, 3... with no gaps.',
    )
  })

  it('names two quests on the same step', () => {
    expect(chainProblems([quest('a', 1), quest('b', 1)], ['noelani'])).toContain('Hero "noelani": quests "a" and "b" both have step 1.')
  })

  it('names a step that isn’t a whole number from 1', () => {
    expect(chainProblems([quest('a', 0)], ['noelani'])).toContain('Quest "a": its step 0 isn’t a whole number from 1 up.')
  })

  it('names a hero with no quests, who could never join', () => {
    expect(chainProblems([quest('a', 1)], ['noelani', 'zed'])).toContain('Hero "zed" has no quests in src/uniqueHeroes/quests/data/, so they can never join.')
  })
})

describe('bookProblems', () => {
  it('checks every quest and every chain together', () => {
    const broken = { ...goodQuest(), id: 'noelani-2', step: 3, start: 'nope' }
    const problems = bookProblems({ 'noelani-1': goodQuest(), 'noelani-2': broken }, KNOWN)
    expect(problems).toContain('Quest "noelani-2": its start scene "nope" isn’t one of its scenes (hello, climb, fight, bye).')
    expect(problems.some((problem) => problem.startsWith('Hero "noelani": no quest has step 2'))).toBe(true)
  })
})
