# Story content

`events.json` and `pieces.json` come from n's Godot game Quest (cymoto/quest, `data/story/`). The format is the same, described in Quest's `data/story/EVENT_FORMAT.md`. The loader in `src/quests/story/loadStory.ts` checks both files when the game starts, and its test fails if anything is wrong.

What changed when they were copied over, because this game has no classes:

- A class check like `"requires": "cleric"` became a stat check: `{ "stat": "FAI", "atLeast": 5 }`. Cleric is Faith, paladin is Toughness (`DEF`), elf is Agility and pirate is Strength. `{ "has": ["cleric", "paladin"] }` became `{ "all": [...] }` of the two stat checks.
- A class target like `"to": "cleric"` became `"to": "best_FAI"`: whoever in the party has the most Faith.
- Text that named a class ("The Cleric kneels") now has a blank, `{best_FAI} kneels`, filled with that adventurer's name. Two lines that called the paladin "his" were reworded so they fit anyone.

Stat codes: `STR` Strength, `DEF` Toughness, `AGI` Agility, `FAI` Faith, plus `INT` Intelligence and `WIS` Wisdom for new events. (Charisma is out for now.)

In single player you choose for the whole party, so `voters` and `{voters}` mean the whole party, every vote condition counts everyone as voting for the choice, and `outvoted` never runs. It stays in the files for multiplayer.

Stat changes from events last until the quest ends. Fight effects (`fight`, `spawn`, `remove`, `boss`) set up the grid battle at the end of the quest (see `src/battle/setup.ts`). `ready` is written down but not used yet, because there are no skills or ults yet. The `mood`, `timeOfDay` and `image` fields aren't used yet.

Added here, not in Quest: choices where the party helps travellers (the wounded stranger, the merchant stuck in the mud, the lost pilgrims) give the quest the tag `helped_travellers`. A party that comes home with it makes a village grateful for a while (see `src/map/villageMoods.ts`).

Follow-up events, also added here: an event with `"requires": { "hasTag": ... }` only comes after an earlier choice gave the quest that tag, and is six times likelier than usual once it can come (see `src/quests/story/pickEvent.ts`). The four so far: the wolves you fed come back (`wolf_friends`), the skeleton scout reports (`skeleton_scout`), the deserter you spared brings friends (`spared_deserter`), and the merchant you helped pays you back (`helped_merchant`). Their pictures reuse the first event's picture.
