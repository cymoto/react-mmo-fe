/**
 * Noelani's first quest (step 1 of her chain). This file's name, noelani-1, is the quest's id.
 * See ../README.md for how to write one, and ../questTypes.ts for every field.
 * Any .ts file in this folder is picked up by itself (see ../questBook.ts): nothing else to change.
 *
 * The story (a first draft, every word of it a guess): Noelani is a gunslinger hunting the
 * Rattlesnake Gang, who robbed the caravans on the canyon road. Your party meets her at the
 * crossroads inn. You can storm the gang's camp from the front (more bandits, but rested) or
 * climb round through the canyon (fewer bandits, but the climb hurts). Then their leader,
 * Sable Jack, either gives up or fights it out. Win, and Noelani joins you.
 */
import type { UniqueQuestData } from '../questTypes'

const quest: UniqueQuestData = {
  heroId: 'noelani',
  step: 1,
  name: 'the blue-haired gunslinger',
  blurb: 'A gunslinger with long blue hair is hunting the Rattlesnake Gang. Ride with her and see it through.',
  place: 'the canyon road',
  // Guesses: about a usual 4-stop quest's reward, plus the hero herself.
  reward: { copper: 400, experience: 60 },
  challengeRating: 1,
  seed: 0x0e1a,
  // Noelani, the narrator and you can always speak; anyone else is listed here.
  cast: {
    innkeeper: { name: 'The innkeeper', portrait: null },
    jack: { name: 'Sable Jack', portrait: null },
  },
  start: 'inn',
  scenes: {
    inn: {
      kind: 'dialogue',
      lines: [
        { speaker: 'narrator', text: 'The crossroads inn is quiet. On the end of the bar sits a girl with long blue hair, two pistols on her hips.' },
        { speaker: 'innkeeper', side: 'right', text: 'That one rode in this morning asking about the Rattlesnake Gang. Nobody asks about them twice.' },
        { speaker: 'noelani', side: 'left', text: 'You must be {you}. The kingdom’s finest, they said. You took your time.' },
        { speaker: 'you', side: 'right', text: 'We heard the caravans on the canyon road keep going missing.' },
        { speaker: 'noelani', side: 'left', text: 'The Rattlesnake Gang. I’ve been on their trail for a month. Tonight I end it.' },
      ],
      choices: [
        { label: 'Who are you?', next: 'who' },
        { label: 'Then let’s ride.', next: 'plan' },
      ],
    },
    who: {
      kind: 'dialogue',
      lines: [
        { speaker: 'noelani', side: 'left', text: 'Noelani. I hunt people who hurt people. It pays badly.' },
        { speaker: 'noelani', side: 'left', text: 'Their leader, Sable Jack, burned my village’s grain stores. So this one I’d do for free.' },
        { speaker: 'you', side: 'right', text: 'Then we’ll help you do it.' },
      ],
      next: 'plan',
    },
    plan: {
      kind: 'dialogue',
      lines: [
        { speaker: 'noelani', side: 'left', text: 'Their camp sits in the mouth of the canyon. We can walk straight in the front, guns out.' },
        { speaker: 'noelani', side: 'left', text: 'Or we climb round through the canyon and drop on them from behind. Fewer of them, but it’s a hard climb.' },
      ],
      choices: [
        { label: 'Storm the camp from the front', next: 'front-fight' },
        { label: 'Climb round through the canyon', next: 'canyon' },
      ],
    },
    canyon: {
      kind: 'event',
      title: 'The canyon climb',
      image: 'rockslide',
      text: [
        'The canyon walls are steep and loose. Halfway up, a ledge gives way under your feet.',
        'Noelani is already at the top, waving you on.',
      ],
      choices: [
        { label: 'Push on, scrapes and all', next: 'back-fight', effects: { hp: -3 }, result: ['The climb leaves everyone scraped and bruised.'] },
        { label: 'Wait and find a safer path', next: 'back-fight', effects: { hp: -1, rewardCopper: -100 }, result: ['The safer path is slow. The gang has hidden some of the loot by the time you get there.'] },
      ],
    },
    'front-fight': {
      kind: 'battle',
      foe: 'the Rattlesnake Gang',
      enemies: [{ kind: 'bandit' }, { kind: 'bandit' }, { kind: 'bandit_archer' }, { kind: 'bandit_brute' }, { kind: 'bandit_musketeer' }],
      next: 'jack',
    },
    'back-fight': {
      kind: 'battle',
      foe: 'the Rattlesnake Gang',
      enemies: [{ kind: 'bandit' }, { kind: 'bandit_archer' }, { kind: 'bandit_brute' }],
      next: 'jack',
    },
    jack: {
      kind: 'dialogue',
      lines: [
        { speaker: 'narrator', text: 'The last of the gang run for the hills. A tall man in a black coat stands alone by the fire.' },
        { speaker: 'jack', side: 'right', text: 'Blue hair. I remember you. You were a lot smaller when I lit up your village.' },
        { speaker: 'noelani', side: 'left', text: 'I grew. Drop the gun, Jack.' },
        { speaker: 'jack', side: 'right', text: 'Make me.' },
      ],
      choices: [
        { label: 'Talk him down', next: 'surrender' },
        { label: 'Settle it', next: 'jack-fight' },
      ],
    },
    surrender: {
      kind: 'dialogue',
      lines: [
        { speaker: 'you', side: 'right', text: 'Your gang is gone, Jack. Walk out of here in chains, or don’t walk out at all.' },
        { speaker: 'narrator', text: 'He looks at the two pistols on Noelani’s hips, and at you. Slowly, he drops his gun.' },
        { speaker: 'noelani', side: 'left', text: 'Huh. I had a whole speech ready.' },
      ],
      next: 'ending',
    },
    'jack-fight': {
      kind: 'battle',
      foe: 'Sable Jack',
      // Guesses: Jack is a musketeer with twice the HP and 20% more attack, and two of his best beside him.
      enemies: [{ kind: 'bandit_musketeer', name: 'Sable Jack', hpPercent: 100, attackPercent: 20 }, { kind: 'bandit' }, { kind: 'bandit_brute' }],
      next: 'ending',
    },
    ending: {
      kind: 'dialogue',
      lines: [
        { speaker: 'narrator', text: 'By morning the stolen grain is loaded on carts, headed home to the villages it was taken from.' },
        { speaker: 'noelani', side: 'left', text: 'A month of chasing, and it took you lot one night. Not bad, {you}.' },
        { speaker: 'noelani', side: 'left', text: 'I’ve got nowhere I need to be. Mind if I tag along?' },
        { speaker: 'narrator', text: 'Noelani joins your kingdom.' },
      ],
      next: null,
    },
  },
}

export default quest
