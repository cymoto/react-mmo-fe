# Unique heroes' quests

A unique hero (like Noelani) has their own quests: a set story, not rolled from random events. Each quest is plain data in a `.ts` file here, written in the shapes from `questTypes.ts`. Noelani's are in `noelaniQuests.ts`.

## Adding or changing a quest

1. Write the quest in its hero's file (or a new file), as a `UniqueQuest`.
2. Add it to `UNIQUE_QUESTS` in `questBook.ts`.
3. Add its id to the hero's `questChain` in `src/config/uniqueHeroes.ts`. The hero offers their chain's quests one at a time, in order, and joins you after the last one.
4. Run `npm test`. `tests/questContent.test.ts` checks every quest: each scene it leads to exists, every scene can be reached, some way through ends it, every speaker is in the cast (or is `narrator` or `you`), and every enemy kind is real.

## A quest

| Field | What it is |
| --- | --- |
| `id` | Like `noelani-1`, the same as in `questChain` |
| `heroId` | Whose quest it is, like `noelani`. They go along, and you control them in its battles |
| `name`, `blurb`, `place` | What the Quest board card says |
| `reward` | `{ copper, experience }`: paid when it's won (experience for each party member, the hero too) |
| `challengeRating` | How tough its battles' enemies are, unless a battle says otherwise |
| `seed` | Its own dice seed. The same seed gives the same battle maps each time it's played |
| `cast` | Everyone who talks besides the narrator and you, by the key their lines use: `{ uniqueHero: 'noelani' }` (name and portrait from the hero) or `{ name: 'Sable Jack', portrait: null }` (a picture path under `public/`, or `null` for just a name) |
| `start` | The first scene's id |
| `scenes` | Every scene, by id |

The quest starts at `start` and goes from scene to scene. A scene that leads to `null` wins the quest.

## Scenes

**Dialogue** (`kind: 'dialogue'`): JRPG-style talk. Each line is `{ speaker, side, text }`: `speaker` is `narrator` (no name or portrait), `you` (your own character) or a cast key; `side` is `left` (the default) or `right`, where their portrait stands. `{you}` in the text becomes your character's name. The player clicks (or presses Enter or Space) through the lines.

**Event** (`kind: 'event'`): a story card with a `title`, `text` (a list of paragraphs) and maybe an `image` (a picture name from `public/art/events/`, like `rockslide`).

A dialogue or event scene ends one of two ways:

- `next: 'scene-id'` goes straight on (`next: null`, or no `next` at all, wins the quest).
- `choices: [...]` shows a button for each choice after the last line (the number keys pick them too). Each choice is `{ label, next, effects, result }`: `next` is where it leads (this is how the story branches), `effects` can change `hp` (added to everyone standing; nobody goes below 1 or above their most) and `rewardCopper` (added to the reward), and `result` lines show at the top of the next scene, with a line for each effect.

**Battle** (`kind: 'battle'`): a set battle on the grid. `foe` is who you fight ("the Rattlesnake Gang", for the battle's title and "You beat ...!"). `enemies` lists them in the order they stand, each `{ kind, name, hpPercent, attackPercent }`: `kind` is from `src/config/enemies.ts`, the rest are optional (a name of its own, and HP or attack up or down by that percent, like `100` for double HP). `challengeRating` and `ambush: true` (the enemies move first) are optional too. `next` is where the story goes after a win. Losing fails the quest: the hero leaves and the quest can be tried again from the board. The battle is also lost if the hero or your own character falls. No set battle has a boss, so it never unlocks a town.

## The rules

- `questBook.ts`: every quest, and each hero's next one for the board.
- `uniqueQuestStart.ts`: starting one (the `startUniqueQuest` action).
- `questScenes.ts`: going from scene to scene (`advanceUniqueQuest`), and on after a battle (the usual `continueQuest` hands a unique quest to it).
- `choiceEffects.ts`: what a choice changes.
- `setBattle.ts`: the set battles.
- `uniqueQuestEnd.ts`: winning (the hero joins after the last quest of the chain) and losing.

The screens are in `src/ui/uniqueHeroes/`. Admins can play any scene of a quest without starting it, in Info > Previews > Unique heroes (`src/ui/info/previews/UniqueHeroesPreview.tsx`), handy for checking new dialogue.
