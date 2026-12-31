import { describe, expect, it } from 'vitest'
import { outcomeText } from '../outcomeWords'

describe('outcomeText', () => {
  it('leaves out narration and says "no effect" when nothing else happens', () => {
    expect(outcomeText(['You walk on.'])).toBe('no effect')
    expect(outcomeText([])).toBe('no effect')
  })

  it('names who an HP or stat change is for, and how long a stat change lasts', () => {
    expect(outcomeText([{ heal: 15, to: 'party' }])).toBe('everyone heals 15 HP')
    expect(outcomeText([{ hurt: 10, to: 'best_FAI' }])).toBe('the hero with the most Faith takes 10 damage')
    expect(outcomeText([{ stat: 'FAI', add: -2, to: 'voters' }])).toBe('everyone gets -2 Faith for the rest of the quest')
    expect(outcomeText([{ buffNextBattle: 'STR', add: 1, to: 'random' }])).toBe('a random hero gets +1 Strength for the next battle')
  })

  it('puts the parts together with semicolons', () => {
    expect(outcomeText(['Warm light.', { heal: 15, to: 'party' }, { copper: 150 }])).toBe('everyone heals 15 HP; the reward goes up by 150 copper')
  })

  it('describes changes to the next battle', () => {
    expect(outcomeText([{ fight: 'ambush' }])).toBe('the enemies will get the first move in the next battle')
    expect(outcomeText([{ spawn: 'skeleton', count: 2 }])).toBe('2 more Skeletons in the next battle')
    expect(outcomeText([{ remove: 'skeleton' }])).toBe('1 fewer Skeleton in the next battle (another minion if there is none)')
    expect(outcomeText([{ boss: -10 }])).toBe('the boss has -10% HP')
    expect(outcomeText([{ enemyHp: 20 }])).toBe('the enemies have +20% HP in the next battle')
    expect(outcomeText([{ enemyAttack: -10 }])).toBe('the enemies have -10% attack in the next battle')
  })

  it('describes supplies, copper and tags', () => {
    expect(outcomeText([{ gainSupplies: 'arrows', amount: 5 }])).toBe('the party gains 5 arrows')
    expect(outcomeText([{ loseSupplies: 'reverence', amount: 3 }])).toBe('the party loses 3 reverence')
    expect(outcomeText([{ copper: -100 }])).toBe('the reward goes down by 100 copper')
    expect(outcomeText([{ addTag: 'wolf_friends' }])).toBe('marks the party "wolf friends" for later stops')
  })

  it('writes a stat roll as pass and fail, with its odds', () => {
    const step = { if: { stat: 'FAI', atLeast: 5 }, then: [{ copper: 200 }, { heal: 3, to: 'party' }], else: [{ spawn: 'skeleton', count: 2 }] }
    expect(outcomeText([step])).toBe(
      'Pass a Faith check (needs 5: 60% at 5, 10% more or less per point): the reward goes up by 200 copper, everyone heals 3 HP. ' +
        'Fail: 2 more Skeletons in the next battle',
    )
  })

  it('writes coin flips and stat chances with their odds', () => {
    expect(outcomeText([{ if: { chance: 0.3 }, then: [{ copper: 50 }] }])).toBe('30% chance: the reward goes up by 50 copper')
    expect(outcomeText([{ if: { statChance: 'AGI', base: 0.2, perPoint: 0.08 }, then: [{ fight: 'headstart' }], else: [{ fight: 'ambush' }] }])).toBe(
      'Pass an Agility roll (20% + 8% per point of the best Agility): you will get the first move in the next battle. ' +
        'Fail: the enemies will get the first move in the next battle',
    )
  })

  it('puts "an" before a stat that starts with a vowel', () => {
    expect(outcomeText([{ if: { stat: 'INT', atLeast: 4 }, then: [] }])).toContain('Pass an Intelligence check (needs 4')
  })

  it('says "Fail: no effect" for a roll with nothing on failing, and "Otherwise" only when there is an else', () => {
    expect(outcomeText([{ if: { stat: 'STR', atLeast: 3 }, then: [{ copper: 10 }] }])).toMatch(/Fail: no effect$/)
    expect(outcomeText([{ if: { hasTag: 'x' }, then: [], else: [{ copper: 10 }] }])).toBe('If an earlier stop marked the party "x": no effect. Otherwise: the reward goes up by 10 copper')
  })

  it('writes other checks as if / otherwise', () => {
    expect(outcomeText([{ if: { hasTag: 'wolf_friends' }, then: [{ heal: 5 }] }])).toBe(
      'If an earlier stop marked the party "wolf friends": everyone heals 5 HP',
    )
    expect(outcomeText([{ if: { unanimous: true }, then: [{ heal: 20, to: 'party' }] }])).toBe(
      'If everyone voted for it (always, in single player): everyone heals 20 HP',
    )
  })

  it('names the ready move, and says it is not in battles yet', () => {
    expect(outcomeText([{ ready: 'ult', to: 'best_STR' }])).toBe('the hero with the most Strength starts the next battle with their ult ready (not in battles yet)')
  })

  it('describes the expedition effects', () => {
    expect(outcomeText([{ haul: 20 }])).toBe('the haul grows by 20%')
    expect(outcomeText([{ haul: -10 }])).toBe('the haul shrinks by 10%')
    expect(outcomeText([{ battle: 'site' }])).toBe('a fight with what is inside the site (winning raises the haul by the site’s bonus; nobody inside: the bonus at once)')
    expect(outcomeText([{ battle: 'site', ambush: true }])).toBe(
      'a fight with what is inside the site, the enemies moving first (winning raises the haul by the site’s bonus; nobody inside: the bonus at once)',
    )
    expect(outcomeText([{ battle: 'site', ready: true }])).toContain('a fight with what is inside the site, the enemies losing their first turn')
    expect(outcomeText([{ battle: [{ kind: 'giant_spider', count: 2 }], foe: 'the giant spiders', bonus: 30 }])).toBe('a fight with 2 Giant spiders (winning raises the haul by 30%)')
    expect(outcomeText([{ scout: true }])).toBe('shows exactly what is inside the site and how many, and marks it scouted (its scouted choices show next)')
    expect(outcomeText([{ sneak: true }])).toBe('slips past what is inside the site, for half its bonus and no fight')
  })

  it('describes the expedition checks', () => {
    expect(outcomeText([{ if: { scouted: true }, then: [{ haul: 5 }] }])).toBe('If the site was scouted: the haul grows by 5%')
    expect(outcomeText([{ if: { scouted: false }, then: [{ haul: 5 }] }])).toBe('If the site wasn’t scouted yet: the haul grows by 5%')
    expect(outcomeText([{ if: { siteIs: 'ghosts' }, then: [{ haul: 5 }] }])).toBe('If the site holds ghosts: the haul grows by 5%')
  })
})
