# Unique heroes' quests

A unique hero (like Noelani, Vairess or Penelope) has their own quests: a set story, not rolled from random events. Every quest is **one JSON file** in `data/`, like `data/noelani-1.json` (Noelani hunts the Rattlesnake Gang), `data/vairess-1.json` (Vairess saves her grove from woodcutters and their hired bandits) or `data/penelope-1.json` (Penelope fetches her kidnapped master back from the Red Hand gang, with an Agility check and a Wisdom check on the way in): its dialogue, scenes, choices and what they change, events, set battles (which enemies, how tough), the reward and its place in the hero's chain are all in that one file. You never have to touch the game's rules or screens to change a story, add a quest, or even add a whole new unique hero: everything below is editing or copying data files.

- **The file's name is the quest's id.** `data/noelani-1.json` is the quest `noelani-1`. Any `.json` file in `data/` is picked up by itself (there's no list to add it to). The one exception is `data/quest.schema.json`, which describes the files.
- **Each quest says whose it is and where it comes in their chain**: `"heroId": "noelani"` and `"step": 1`. The hero offers their quests one at a time, in step order (1, then 2, then 3...), and joins you after the last one.
- **Your editor helps as you type.** Every quest file starts with `"$schema": "./quest.schema.json"`. Editors like VS Code (and JetBrains IDEs) read that schema, so they suggest the fields that can go where you are (Ctrl+Space), show what each one means when you hover over it, and underline a misspelled field, a missing one, text where a number goes, or a scene `kind` that isn't one.
- **Check your work with `npm test`.** It checks every quest file in two steps, and prints one plain line for each mistake:
  1. **The file's shape** (`questFiles.ts`, against the same `data/quest.schema.json`), naming the file and the place in it:
     `Quest file "noelani-1.json", at scenes.inn.lines[2]: "speker" isn’t a field here (did you mean "speaker"?). It can have: speaker, side, text.`
     It catches an unknown or misspelled field, a missing one, a value of the wrong kind (text, a number, a whole number, true/false, a list, null), a scene `kind` or portrait `side` that isn't one of the choices, and a `step` below 1. A file with a shape mistake is left out of the game until it's fixed (the game still runs), and Info > Previews > Unique heroes lists why at the top.
  2. **The story** (the data check, `questCheck.ts`, run by `tests/questContent.test.ts`), naming the quest and the scene:
     `Quest "noelani-1", scene "climb": it leads to "fihgt", which isn’t one of the quest’s scenes.`
     It catches: a `next` or choice (or a checked choice's `fail`) pointing at a scene that isn't there, a scene nothing leads to, a scene with no way out to the end (it only loops back), an empty dialogue, an empty line, a choice with no words, an empty `choices` list, a speaker nobody knows, an event with no title or text, an event picture that isn't in `public/art/events/`, a battle with no enemies, an enemy kind that isn't in `src/config/enemies.ts`, a hero that isn't in `src/config/uniqueHeroes.ts`, a cast portrait file that isn't there, and in each hero's chain a missing step (a gap), two quests on the same step, or a hero with no quests at all.
- **See it played** (admins only): Info > Previews > Unique heroes. Pick the hero at the top, then any quest and any scene in the Dialogue preview: it plays in the real dialogue box, choices follow the story (with what they did at the top of the next scene), and a battle goes on as if it was won. New heroes, quests and scenes show up there by themselves. Nothing there changes your game. With `npm run dev` running, saving a file updates the page.

### JSON in two minutes

- Every word in quotes is in **double quotes**: `"speaker": "noelani"`. An apostrophe inside them is fine (`"I've"`), but the story uses the curly one (`’`, as in `I’ve`).
- A comma goes **between** items, never after the last one: `[1, 2, 3]`, not `[1, 2, 3,]`. (Your editor underlines a stray one.)
- JSON has no comments. For notes to yourself (what a scene is for, which numbers are guesses), use a `"note"` field: a quest and every scene can have one, and the game never shows it.
- `null` (no quotes) means "nothing": `"next": null` wins the quest; `"portrait": null` is no picture.
- In a line's words, `{you}` becomes your own character's name.

## Recipes

### Add a line of dialogue

Find the scene in the quest's file and add a line to its `lines` (one line per `{ ... }`, a comma between them):

```json
"lines": [
  { "speaker": "noelani", "side": "left", "text": "You must be {you}." },
  { "speaker": "you", "side": "right", "text": "That’s me." },
  { "speaker": "narrator", "text": "Somewhere, a dog barks." }
]
```

`speaker` is one of:

- `narrator`: no name and no portrait, just the words (so no `side`),
- `you`: your own character (their name and round portrait),
- any unique hero's id, like `noelani` (their name and portrait come from `src/config/uniqueHeroes.ts`),
- anyone in the quest's `cast` (see below), like `innkeeper`.

`side` is where their portrait stands: `left` (the default when left out) or `right`.

### Add someone new who talks (the cast)

Anyone who isn't the narrator, you or a unique hero goes in the quest's `cast`, by the key their lines use:

```json
"cast": {
  "innkeeper": { "name": "The innkeeper", "portrait": null },
  "jack": { "name": "Sable Jack", "portrait": "/art/portraits/custom/jack.png" }
}
```

`portrait` is a 96 x 144 picture under `public/`, or `null` for just a name. (A unique hero can be in the cast too, as `{ "uniqueHero": "noelani" }`, but needs no entry to speak.)

### A choice that branches

End a dialogue or event scene with `choices` instead of `next`. Each choice is a button, and its `next` says which scene it leads to (`null` wins the quest right there):

```json
"plan": {
  "kind": "dialogue",
  "lines": [{ "speaker": "noelani", "text": "Front door, or the back way?" }],
  "choices": [
    { "label": "Storm the camp from the front", "next": "front-fight" },
    { "label": "Climb round through the canyon", "next": "canyon" },
    { "label": "Go home", "next": null }
  ]
}
```

A choice can also change things, and say what happened at the top of the next scene:

```json
{
  "label": "Push on, scrapes and all",
  "next": "back-fight",
  "effects": { "hp": -3, "rewardCopper": 100 },
  "result": ["The climb leaves everyone scraped and bruised."]
}
```

- `effects` (optional, and each part of it too):
  - `hp`: added to everyone still standing (below 0 takes HP away). Nobody goes below 1 or above their most HP from a choice.
  - `rewardCopper`: added to the quest's reward (paid when it's won; below 0 takes some away).
- `result` (optional): lines shown at the top of the next scene (a line for each effect is added by itself).

### A choice with a stat check

A choice can roll a stat check, like an Agility check to sneak in or a Wisdom check to talk your way past the guards. The party member still standing with the best of that stat rolls with the quest's dice: 60% when they have exactly the `need`, 10% more for each point over and 10% less for each point under, never below 5% or above 95% (the same numbers as the usual quests' stat rolls, in `src/config/quests.ts`). The button shows the check and its chance, like "Sneak in through the broken back wall (Agility check, 50%)", and the next scene starts with how it went, like "Agility check passed (Mira, 5 Agility)."

```json
{
  "label": "Sneak in through the broken back wall",
  "next": "sneak",
  "result": ["You slip through the rubble and into the yard without a sound."],
  "check": {
    "stat": "agility",
    "need": 4,
    "fail": { "next": "spotted", "effects": { "hp": -2 }, "result": ["The whole wall comes down with a crash."] }
  }
}
```

- The choice's own `next`, `effects` and `result` are what happens when the check **passes**.
- `check.stat`: `strength`, `intelligence`, `agility`, `wisdom`, `faith` or `toughness`.
- `check.need`: the stat for a 60% chance.
- `check.fail`: what happens when it **fails** instead: its own `next` (a scene, or `null` to win the quest there), and optional `effects` and `result`, like a choice's.

The same quest played the same way always rolls the same (the dice come from the quest's `seed`). In Info > Previews > Unique heroes, a checked choice on an event card has two buttons, "passes" and "fails", so both ways can be read (a checked choice in a dialogue box previews as passed).

### Add a new scene

Add it to the quest's `scenes` under a new id, and point some `next` or choice at it:

```json
"campfire": {
  "kind": "dialogue",
  "note": "A quiet moment before the last fight.",
  "lines": [
    { "speaker": "noelani", "text": "We rest here tonight." },
    { "speaker": "you", "side": "right", "text": "I’ll take first watch." }
  ],
  "next": "jack"
}
```

`next` is where the story goes after it (`null`, or leaving `next` out, wins the quest). Scene ids are short words with dashes, like `camp-fight`, each used once in the quest. The data check fails if nothing leads to the new scene, so remember to point something at it.

### An event with choices

An event is a story card: a title, a few paragraphs and maybe a picture (a name from `public/art/events/`, without `.png`):

```json
"canyon": {
  "kind": "event",
  "title": "The canyon climb",
  "image": "rockslide",
  "text": [
    "The canyon walls are steep and loose. Halfway up, a ledge gives way under your feet.",
    "Noelani is already at the top, waving you on."
  ],
  "choices": [
    { "label": "Push on, scrapes and all", "next": "back-fight", "effects": { "hp": -3 }, "result": ["Everyone is scraped and bruised."] },
    { "label": "Find a safer path", "next": "back-fight", "effects": { "hp": -1, "rewardCopper": -100 }, "result": ["The gang hid some of the loot meanwhile."] }
  ]
}
```

An event can use `"next": "scene-id"` instead of `choices`, like a dialogue.

### A set battle

```json
"jack-fight": {
  "kind": "battle",
  "foe": "Sable Jack",
  "enemies": [
    { "kind": "bandit_musketeer", "name": "Sable Jack", "hpPercent": 100, "attackPercent": 20 },
    { "kind": "bandit" },
    { "kind": "bandit_brute" }
  ],
  "challengeRating": 2,
  "ambush": true,
  "next": "ending"
}
```

- `foe`: who you fight, for the battle's title and "You beat Sable Jack!".
- `enemies`: in the order they stand. `kind` is an enemy kind from `src/config/enemies.ts` (like `bandit`, `bandit_archer`, `bandit_brute`, `bandit_musketeer`); the data check says so if it isn't one. `name`, `hpPercent` and `attackPercent` are optional: a name of its own, and HP or attack up or down by that percent (`100` is double, `-20` is a fifth less).
- `challengeRating` (optional): how tough they are. Left out: the quest's `challengeRating`.
- `ambush` (optional): `true` and the enemies move first.
- `next`: where the story goes after a win (`null` wins the quest).

The map is the same every try (it comes from the quest's `seed`). Losing fails the quest: the hero leaves, and it can be tried again from the Quest board. It's also lost if the hero or your own character falls, or if you press Give up. No set battle has a boss, so it never unlocks a town.

### Add a second quest to Noelani's chain

1. Make `data/noelani-2.json` (the new file's name is the new quest's id). Copy the whole example below, or copy `data/noelani-1.json` and change it.
2. Set `"step": 2`, a new `name`, `blurb`, `place`, `reward` and `seed` (any whole number; a different seed gives different battle maps), and write its `scenes`, beginning at `start`.
3. `npm test`, then play it in Info > Previews > Unique heroes. Noelani now offers quest 1, then quest 2, and joins after quest 2. (A player who has already finished her chain keeps her: she's joined.)

A whole quest file (this one passes the check as it is):

```json
{
  "$schema": "./quest.schema.json",
  "note": "Noelani goes home. A first draft: every number is a guess.",
  "heroId": "noelani",
  "step": 2,
  "name": "the long road home",
  "blurb": "Noelani wants to see her village again. It isn’t a quiet trip.",
  "place": "the river road",
  "reward": { "copper": 600, "experience": 80 },
  "challengeRating": 2,
  "seed": 3611,
  "cast": {
    "ferryman": { "name": "The ferryman", "portrait": null }
  },
  "start": "road",
  "scenes": {
    "road": {
      "kind": "dialogue",
      "lines": [
        { "speaker": "noelani", "text": "My village is past the river. I haven’t been back in years." },
        { "speaker": "you", "side": "right", "text": "Then let’s go." }
      ],
      "next": "ferry"
    },
    "ferry": {
      "kind": "event",
      "title": "The river ferry",
      "image": "ferry",
      "text": ["An old ferryman waits by a flat boat. He eyes Noelani’s pistols and names a price."],
      "choices": [
        { "label": "Pay him", "next": "crossing", "effects": { "rewardCopper": -50 }, "result": ["The ferryman pockets the coins."] },
        { "label": "Wade across", "next": "crossing", "effects": { "hp": -2 }, "result": ["The water is cold and fast. Everyone is soaked and bruised."] }
      ]
    },
    "crossing": {
      "kind": "dialogue",
      "lines": [
        { "speaker": "ferryman", "side": "right", "text": "Bandits on the far bank. Thought you should know." },
        { "speaker": "noelani", "side": "left", "text": "Of course there are." }
      ],
      "next": "ambush"
    },
    "ambush": {
      "kind": "battle",
      "foe": "the river bandits",
      "enemies": [{ "kind": "bandit" }, { "kind": "bandit_archer" }, { "kind": "bandit", "name": "Big Tam", "hpPercent": 50 }],
      "ambush": true,
      "next": "home"
    },
    "home": {
      "kind": "dialogue",
      "lines": [{ "speaker": "noelani", "text": "Home. Thanks for coming, {you}." }],
      "next": null
    }
  }
}
```

### Add a whole new unique hero

Say the new hero is Kai (`kai`):

1. **Their numbers**: in `src/config/uniqueHeroes.ts`, copy Noelani's entry inside `UNIQUE_HERO_DATA` and give it a new key (their id, lower case). The key is all it takes for the id: the Quest board, the speakers and the admin preview list them by themselves. Their fighting kit is made of optional parts, each with its own numbers: twin `pistols` and `dash` (Noelani), Fae `fists`, `flies` and Fae `talents` (Vairess, numbers in `src/config/faeTalents.ts`), or a spiked `club`, `bodyguard` and `moveBonus` (Penelope). Give the new hero any of them (see `UniqueHeroData` in the same file for every field); a brand-new kind of ability would need new rules.

   ```ts
   kai: {
     name: 'Kai',
     looks: 'A tall man in a long brown coat.',
     look: { gender: 'male', skin: 'tan', hair: 'short', hairColor: 'brown' },
     stats: { strength: 5, intelligence: 3, agility: 4, wisdom: 3, faith: 3, toughness: 4 },
     outfitName: 'Kai’s coat',
     pistols: { name: 'Twin pistols', range: 4, musketDamageTimes: 1.25, shotsPerTurn: 2, gunpowderPerShot: 1 },
     dash: { name: 'Dash', maxTiles: 4, cooldownTurns: 3 }, // cooldownTurns: their turns Dash waits after each use
     gearLevels: [
       { price: 0, attack: 0, defense: 0 },
       { price: priced(5_000), attack: 1, defense: 1 },
       { price: priced(15_000), attack: 2, defense: 2 },
       { price: priced(45_000), attack: 3, defense: 3 },
       { price: priced(135_000), attack: 4, defense: 4 },
     ],
   },
   ```

2. **Their pictures**: a battle sprite sheet and a dialogue portrait. Copy `scripts/sprites/unique/noelani.mjs` to `scripts/sprites/unique/kai.mjs` and `scripts/portraits/noelani.mjs` to `scripts/portraits/kai.mjs`, change `id` (and `sheet`) to `kai`, then run `node scripts/draw-sprite-sheets.mjs`. Or draw them yourself: see "Unique heroes" in `public/art/REPLACE-THE-ART.md` for the exact files, sizes and places (`public/art/sprites/custom/unique/kai.png` and `public/art/portraits/custom/kai.png`). A battle sheet of their own is optional (Noelani's is her on a brown horse, Penelope's, `penelope-battle.mjs`, has her huge club): copy `scripts/sprites/unique/noelani-mounted.mjs` to `kai-mounted.mjs`, change its `id`, and add `battleSheet: { id: 'kai-mounted', attackRow: 'shoot' }` to their entry. Without one they fight in their standing sheet.
3. **Their first quest**: a new file `data/kai-1.json` with `"heroId": "kai"` and `"step": 1` (copy the example above and change it). They can speak in any quest as `kai`, with no cast entry.
4. `npm test` (the data check fails while a hero has no quests, since they could never join), then look at them in Info > Previews > Unique heroes.

## Every field of a quest

| Field | What it is |
| --- | --- |
| `$schema` | Always `"./quest.schema.json"`: lets your editor autocomplete and check the file |
| `note` | Optional. Notes for writers, never shown in the game (every scene can have one too) |
| `heroId` | Whose quest it is, like `noelani`. They go along, and you control them in its battles |
| `step` | Where it comes in that hero's chain: 1, 2, 3... with no gaps |
| `name`, `blurb`, `place` | What the Quest board card says |
| `reward` | `{ "copper": 400, "experience": 60 }`: paid when it's won (experience for each party member, the hero too) |
| `challengeRating` | How tough its battles' enemies are, unless a battle says otherwise |
| `seed` | Its own dice seed (any whole number). The same seed gives the same battle maps each time it's played |
| `cast` | Optional. Everyone else who talks, by the key their lines use (see above) |
| `start` | The first scene's id |
| `scenes` | Every scene, by id: `dialogue`, `event` or `battle` (see the recipes) |

The quest starts at `start` and goes from scene to scene. A scene that leads to `null` wins the quest. Every field, with what it means, is in `data/quest.schema.json` (your editor shows it on hover) and in `questTypes.ts`.

## The rules (for programmers)

- `questBook.ts`: every quest (each `.json` file in `data/`, found with `import.meta.glob`, read by `questFiles.ts`), each hero's chain (`questChainOf`: their quests in step order) and each hero's next one for the board. `QUEST_FILE_PROBLEMS` lists the files left out and why.
- `questFiles.ts`: reads the files: checks each against `data/quest.schema.json` (with `jsonShape.ts`), gives it its file's name as its id and drops the `$schema` line.
- `jsonShape.ts`: a small JSON Schema reader (type, properties, required, additionalProperties, items, enum, const, minimum, oneOf, $ref) with plain-word messages. The schema is the one source of the files' shape for both the editor and the game.
- `questTypes.ts`: the same shapes as TypeScript types. `tests/questFiles.test.ts` keeps the schema and the types in step: a field added to one must be added to the other (and to its example quest there).
- `questCheck.ts`: the data check (`bookProblems`), run over the real files by `tests/questContent.test.ts`.
- `uniqueQuestStart.ts`: starting one (the `startUniqueQuest` action).
- `questScenes.ts`: going from scene to scene (`advanceUniqueQuest`), and on after a battle (the usual `continueQuest` hands a unique quest to it).
- `choiceEffects.ts`: what a choice changes.
- `choiceChecks.ts`: a choice's stat check (its chance, the seeded roll, which way it goes, and the button's words).
- `setBattle.ts`: the set battles.
- `uniqueQuestEnd.ts`: winning (the hero joins after the last quest of the chain) and losing.

A saved game keeps how many of a hero's quests are done (`questsDone`), so adding a quest at the end of a chain is safe; putting one before quests a player has already done would shift them along.

The screens are in `src/ui/uniqueHeroes/`; the admin preview is `src/ui/info/previews/UniqueHeroesPreview.tsx` (its rules in `uniqueHeroPreview.ts`).
