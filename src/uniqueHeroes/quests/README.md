# Unique heroes' quests

A unique hero (like Noelani) has their own quests: a set story, not rolled from random events. Every quest is **one file of plain data** in `data/`, like `data/noelani-1.ts`. You never have to touch the game's rules or screens to change a story, add a quest, or even add a whole new unique hero: everything below is editing or copying data files.

- **The file's name is the quest's id.** `data/noelani-1.ts` is the quest `noelani-1`. Any `.ts` file in `data/` is picked up by itself (there's no list to add it to).
- **Each quest says whose it is and where it comes in their chain**: `heroId: 'noelani'` and `step: 1`. The hero offers their quests one at a time, in step order (1, then 2, then 3...), and joins you after the last one.
- **Check your work with `npm test`.** The data check (`questCheck.ts`, run by `tests/questContent.test.ts`) prints one plain line for each mistake, naming the quest and the scene, like
  `Quest "noelani-1", scene "climb": it leads to "fihgt", which isn’t one of the quest’s scenes.`
  It catches: a `next` or choice pointing at a scene that isn't there, a scene nothing leads to, a scene with no way out to the end (it only loops back), an empty dialogue, an empty line, a choice with no words, an empty `choices` list, a speaker nobody knows, a portrait `side` that isn't `left` or `right`, an event with no title or text, an event picture that isn't in `public/art/events/`, a battle with no enemies, an enemy kind that isn't in `src/config/enemies.ts`, a cast portrait file that isn't there, and in each hero's chain a missing step (a gap), two quests on the same step, or a hero with no quests at all. `npx tsc -b` (part of `npm run build`) also catches a misspelled field or hero id.
- **See it played** (admins only): Info > Previews > Unique heroes. Pick the hero at the top, then any quest and any scene in the Dialogue preview: it plays in the real dialogue box, choices follow the story, and a battle goes on as if it was won. New heroes, quests and scenes show up there by themselves. Nothing there changes your game. With `npm run dev` running, saving a file updates the page.

In a line's words, `{you}` becomes your own character's name. Words go between `'quotes'`; for an apostrophe inside them use the curly one (`’`, as in `I’ve`), or put the words in "double quotes".

## Recipes

### Add a line of dialogue

Find the scene in the quest's file and add a line to its `lines` (each line ends with a comma):

```ts
lines: [
  { speaker: 'noelani', side: 'left', text: 'You must be {you}.' },
  { speaker: 'you', side: 'right', text: 'That’s me.' },          // <- the new line
  { speaker: 'narrator', text: 'Somewhere, a dog barks.' },        // the narrator has no portrait, so no side
],
```

`speaker` is one of:

- `narrator`: no name and no portrait, just the words,
- `you`: your own character (their name and round portrait),
- any unique hero's id, like `noelani` (their name and portrait come from `src/config/uniqueHeroes.ts`),
- anyone in the quest's `cast` (see below), like `innkeeper`.

`side` is where their portrait stands: `left` (the default when left out) or `right`.

### Add someone new who talks (the cast)

Anyone who isn't the narrator, you or a unique hero goes in the quest's `cast`, by the key their lines use:

```ts
cast: {
  innkeeper: { name: 'The innkeeper', portrait: null },                      // just a name, no picture
  jack: { name: 'Sable Jack', portrait: '/art/portraits/custom/jack.png' },  // a 96 x 144 picture under public/
},
```

### A choice that branches

End a dialogue or event scene with `choices` instead of `next`. Each choice is a button, and its `next` says which scene it leads to:

```ts
plan: {
  kind: 'dialogue',
  lines: [{ speaker: 'noelani', text: 'Front door, or the back way?' }],
  choices: [
    { label: 'Storm the camp from the front', next: 'front-fight' },
    { label: 'Climb round through the canyon', next: 'canyon' },
    { label: 'Go home', next: null },   // null wins the quest right here
  ],
},
```

A choice can also change things, and say what happened at the top of the next scene:

```ts
{
  label: 'Push on, scrapes and all',
  next: 'back-fight',
  effects: { hp: -3, rewardCopper: 100 },          // both optional
  result: ['The climb leaves everyone scraped and bruised.'],
},
```

- `hp`: added to everyone still standing (below 0 takes HP away). Nobody goes below 1 or above their most HP from a choice.
- `rewardCopper`: added to the quest's reward (paid when it's won; below 0 takes some away).
- `result`: lines shown at the top of the next scene (a line for each effect is added by itself).

### Add a new scene

Add it to the quest's `scenes` under a new id, and point some `next` or choice at it:

```ts
scenes: {
  // ...the other scenes...
  campfire: {
    kind: 'dialogue',
    lines: [
      { speaker: 'noelani', text: 'We rest here tonight.' },
      { speaker: 'you', side: 'right', text: 'I’ll take first watch.' },
    ],
    next: 'jack',   // where the story goes after it (null, or leaving `next` out, wins the quest)
  },
},
```

Scene ids are short words with dashes, like `camp-fight`, each used once in the quest (an id with a dash needs quotes: `'camp-fight': { ... }`). The data check fails if nothing leads to the new scene, so remember to point something at it.

### An event with choices

An event is a story card: a title, a few paragraphs and maybe a picture (a name from `public/art/events/`, without `.png`):

```ts
canyon: {
  kind: 'event',
  title: 'The canyon climb',
  image: 'rockslide',
  text: [
    'The canyon walls are steep and loose. Halfway up, a ledge gives way under your feet.',
    'Noelani is already at the top, waving you on.',
  ],
  choices: [
    { label: 'Push on, scrapes and all', next: 'back-fight', effects: { hp: -3 }, result: ['Everyone is scraped and bruised.'] },
    { label: 'Find a safer path', next: 'back-fight', effects: { hp: -1, rewardCopper: -100 }, result: ['The gang hid some of the loot meanwhile.'] },
  ],
},
```

An event can use `next: 'scene-id'` instead of `choices`, like a dialogue.

### A set battle

```ts
'jack-fight': {
  kind: 'battle',
  foe: 'Sable Jack',            // for the battle's title and "You beat Sable Jack!"
  enemies: [
    { kind: 'bandit_musketeer', name: 'Sable Jack', hpPercent: 100, attackPercent: 20 },
    { kind: 'bandit' },
    { kind: 'bandit_brute' },
  ],
  challengeRating: 2,           // optional: how tough (left out: the quest's challengeRating)
  ambush: true,                 // optional: the enemies move first
  next: 'ending',               // where the story goes after a win (null wins the quest)
},
```

- `kind` is an enemy kind from `src/config/enemies.ts` (like `bandit`, `bandit_archer`, `bandit_brute`, `bandit_musketeer`). The data check says so if it isn't one.
- `name`, `hpPercent` and `attackPercent` are optional: a name of its own, and HP or attack up or down by that percent (`100` is double, `-20` is a fifth less).
- The map is the same every try (it comes from the quest's `seed`). Losing fails the quest: the hero leaves, and it can be tried again from the Quest board. It's also lost if the hero or your own character falls. No set battle has a boss, so it never unlocks a town.

### Add a second quest to Noelani's chain

1. Copy `data/noelani-1.ts` to `data/noelani-2.ts` (the new file's name is the new quest's id).
2. In the new file set `step: 2`, a new `name`, `blurb`, `place`, `reward` and `seed` (any number; a different seed gives different battle maps), and write its `scenes`, beginning at `start`.
3. `npm test`. Noelani now offers quest 1, then quest 2, and joins after quest 2. (A player who has already finished her chain keeps her: she's joined.)

A whole quest file looks like this:

```ts
import type { UniqueQuestData } from '../questTypes'

const quest: UniqueQuestData = {
  heroId: 'noelani',
  step: 2,
  name: 'the long road home',
  blurb: 'Noelani wants to see her village again. It isn’t a quiet trip.',
  place: 'the river road',
  reward: { copper: 600, experience: 80 },
  challengeRating: 2,
  seed: 0x0e1b,
  start: 'road',
  scenes: {
    road: {
      kind: 'dialogue',
      lines: [
        { speaker: 'noelani', text: 'My village is past the river. I haven’t been back in years.' },
        { speaker: 'you', side: 'right', text: 'Then let’s go.' },
      ],
      next: 'ambush',
    },
    ambush: { kind: 'battle', foe: 'the river bandits', enemies: [{ kind: 'bandit' }, { kind: 'bandit_archer' }], ambush: true, next: 'home' },
    home: {
      kind: 'dialogue',
      lines: [{ speaker: 'noelani', text: 'Home. Thanks for coming, {you}.' }],
      next: null,
    },
  },
}

export default quest
```

### Add a whole new unique hero

1. **Their numbers**: in `src/config/uniqueHeroes.ts`, copy Noelani's entry inside `UNIQUE_HERO_DATA` and give it a new key (their id, lower case, like `kai`), name, looks, stats, gear levels, pistols and Dash. The key is all it takes for the id: the Quest board, the speakers and the admin preview list them by themselves. (Every unique hero has twin pistols and Dash, with their own numbers; a brand-new kind of ability would need new rules.)
2. **Their pictures**: a battle sprite sheet and a dialogue portrait. Copy `scripts/sprites/unique/noelani.mjs` to `scripts/sprites/unique/kai.mjs` and `scripts/portraits/noelani.mjs` to `scripts/portraits/kai.mjs`, change `id` (and `sheet`) to `kai`, then run `node scripts/draw-sprite-sheets.mjs`. Or draw them yourself: see "Unique heroes" in `public/art/REPLACE-THE-ART.md` for the exact files, sizes and places (`public/art/sprites/custom/unique/kai.png` and `public/art/portraits/custom/kai.png`). A battle sheet of their own is optional (Noelani's is her on a brown horse): copy `scripts/sprites/unique/noelani-mounted.mjs` to `kai-mounted.mjs`, change its `id`, and add `battleSheet: { id: 'kai-mounted', attackRow: 'shoot' }` to their entry. Without one they fight in their standing sheet.
3. **Their first quest**: a new file `data/kai-1.ts` with `heroId: 'kai'` and `step: 1` (copy Noelani's and change it). They can speak in any quest as `kai`, with no cast entry.
4. `npm test` (the data check fails while a hero has no quests, since they could never join), then look at them in Info > Previews > Unique heroes.

## Every field of a quest

| Field | What it is |
| --- | --- |
| `heroId` | Whose quest it is, like `noelani`. They go along, and you control them in its battles |
| `step` | Where it comes in that hero's chain: 1, 2, 3... with no gaps |
| `name`, `blurb`, `place` | What the Quest board card says |
| `reward` | `{ copper, experience }`: paid when it's won (experience for each party member, the hero too) |
| `challengeRating` | How tough its battles' enemies are, unless a battle says otherwise |
| `seed` | Its own dice seed. The same seed gives the same battle maps each time it's played |
| `cast` | Optional. Everyone else who talks, by the key their lines use (see above) |
| `start` | The first scene's id |
| `scenes` | Every scene, by id: `dialogue`, `event` or `battle` (see the recipes) |

The quest starts at `start` and goes from scene to scene. A scene that leads to `null` wins the quest. The shapes, with a comment on every field, are in `questTypes.ts`.

## The rules (for programmers)

- `questBook.ts`: every quest (each file in `data/`, found with `import.meta.glob`, its id from its file name), each hero's chain (`questChainOf`: their quests in step order) and each hero's next one for the board.
- `questCheck.ts`: the data check (`bookProblems`), run over the real files by `tests/questContent.test.ts`.
- `uniqueQuestStart.ts`: starting one (the `startUniqueQuest` action).
- `questScenes.ts`: going from scene to scene (`advanceUniqueQuest`), and on after a battle (the usual `continueQuest` hands a unique quest to it).
- `choiceEffects.ts`: what a choice changes.
- `setBattle.ts`: the set battles.
- `uniqueQuestEnd.ts`: winning (the hero joins after the last quest of the chain) and losing.

A saved game keeps how many of a hero's quests are done (`questsDone`), so adding a quest at the end of a chain is safe; putting one before quests a player has already done would shift them along.

The screens are in `src/ui/uniqueHeroes/`; the admin preview is `src/ui/info/previews/UniqueHeroesPreview.tsx` (its rules in `uniqueHeroPreview.ts`).
