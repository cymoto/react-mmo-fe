/**
 * The real quest kind files in data/ (bossQuests.json, campQuests.json, aidQuests.json):
 * they load with no mistakes, every villain a quest names is real, and they hold the
 * numbers the game had before they moved into JSON (so the game plays just the same).
 */
import { describe, expect, it } from 'vitest'
import { STORY } from '../../story/library'
import { AID_QUEST_KIND, BOSS_QUEST_KIND, CAMP_QUEST_KIND, QUEST_KIND_PROBLEMS } from '../questKinds'
import { bossQuestStoryProblems } from '../bossQuestKind'

describe('the real quest kind files', () => {
  it('have no mistakes (each line below names the file and the field to fix)', () => {
    // toEqual([]) prints every problem's message if there are any.
    expect(QUEST_KIND_PROBLEMS).toEqual([])
    expect(bossQuestStoryProblems(BOSS_QUEST_KIND, STORY.villains)).toEqual([])
  })

  it('keep the boss quest numbers the game had in src/config/quests.ts', () => {
    expect(BOSS_QUEST_KIND).toMatchObject({ boardSize: 3, stops: { min: 3, max: 5 }, rewardPerStop: { copper: 1000, experience: 40 }, challengeRating: 1 })
    expect(BOSS_QUEST_KIND.quests.map((quest) => quest.name)).toEqual([
      'the stolen bell of {place}',
      'the buried crown of {place}',
      'the last lantern of {place}',
      'the drowned saint of {place}',
    ])
    // A quest that says nothing else is as likely as any other (weight 1), with a rolled villain, place and stops.
    expect(BOSS_QUEST_KIND.quests[0]).toEqual({ name: 'the stolen bell of {place}', weight: 1 })
  })

  it('keep the bandit camp quest’s name and bonus', () => {
    expect(CAMP_QUEST_KIND).toEqual({ name: 'the bandit camp on the road to {village}', rewardBonus: 1.5 })
  })

  it('keep the aid quest numbers the game had in src/config/aidQuests.ts', () => {
    expect(AID_QUEST_KIND).toEqual({
      name: '{kingdom} needs aid',
      everyHours: 3,
      cargo: { min: 50, max: 500, roundTo: 10, step: 100 },
      reward: { copper: 250_000, copperPerStep: 50_000, experiencePerStop: 40 },
      challengeRating: { base: 1, perStep: 0.5 },
      convoyStrength: { base: 1, perStep: 0.5 },
      pirateRating: { base: 2, perStep: 1 },
      routes: {
        ground: { label: 'Ground', stops: ['event', 'convoy', 'event', 'convoy'] },
        naval: { label: 'Naval', stops: ['event', 'sea', 'event', 'sea'] },
        both: { label: 'Naval and ground', stops: ['event', 'sea', 'sea', 'event', 'convoy', 'convoy'] },
      },
    })
  })
})
