# Story content

`events.json` and `pieces.json` come from n's Godot game Quest (cymoto/quest, `data/story/`). The format is the same, described in Quest's `data/story/EVENT_FORMAT.md`. The loader in `src/quests/story/loadStory.ts` reads both files when the game starts and runs every piece through `contentChecker.ts`; its test fails if anything is wrong. Every tag used anywhere must be on the `tags` list in `pieces.json`.

What changed when they were copied over, because this game has no classes:

- A class check like `"requires": "cleric"` became a stat check: `{ "stat": "FAI", "atLeast": 5 }`. Cleric is Faith, paladin is Toughness (`DEF`), elf is Agility and pirate is Strength. `{ "has": ["cleric", "paladin"] }` became `{ "all": [...] }` of the two stat checks.
- A class target like `"to": "cleric"` became `"to": "best_FAI"`: whoever in the party has the most Faith.
- Text that named a class ("The Cleric kneels") now has a blank, `{best_FAI} kneels`, filled with that adventurer's name. Two lines that called the paladin "his" were reworded so they fit anyone.

Stat codes: `STR` Strength, `DEF` Toughness, `AGI` Agility, `FAI` Faith, plus `INT` Intelligence and `WIS` Wisdom for new events. (Charisma is out for now.)

In single player you choose for the whole party, so `voters` and `{voters}` mean the whole party, every vote condition counts everyone as voting for the choice, and `outvoted` never runs. It stays in the files for multiplayer.

The `mood` and `timeOfDay` fields aren't used yet.

## Which bosses an event is for

Every quest has a villain (the boss at the end). Two optional fields on an event say which villains' quests it can come up in (the rules are in `src/quests/story/forVillain.ts`):

- `bosses`: a list of villain names (`"Naeruhn"`), villain tags (`"dragon"`, from `villainTags` in `pieces.json`), or `"any"`. Leave it out for any boss.
- `family`: the minion family the event is about. The families are listed under `families` in `pieces.json`: `skeletons`, `automatons`, `golems`, `drakes` and `thralls` (the Lich of Ehramast's risen dead). The Lich's quests use every family. Leave it out when the event has no minions in it (a shrine, a beggar): it then suits every villain.

Each villain lists the families their quests use under `villainFamilies` in `pieces.json`. A villain who isn't listed uses `skeletons`.

| Villain | Families |
| --- | --- |
| The six undead and troll villains | `skeletons` |
| Dr Warmachine (`machines`) | `automatons` (no skeleton events) |
| Naeruhn (`dragon`) | `skeletons`, `golems`, `drakes` |
| Lich of Ehramast (`undead`, `lich`) | every family: `skeletons`, `automatons`, `golems`, `drakes`, `thralls` |

An event comes up only when both fit. So the skeleton herald (`"family": "skeletons"`) never meets Dr Warmachine, who sends the automaton herald instead.

- For one boss only: `"bosses": ["Dr Warmachine"]` (the name exactly as in `villains`).
- For every boss of a kind: a villain tag, like `"bosses": ["dragon"]` or `["lich"]`.
- For any boss: leave out both `bosses` and `family` (or use `"bosses": ["any"]`).

A softer nudge: an event whose `tags` or `needs` share a tag with the villain's `villainTags` is three times likelier in that villain's quests, but can still come up in others (`VILLAIN_FIT_BOOST` in `src/quests/story/pickEvent.ts`).

If an event's text or its `spawn` effects bring skeletons or other undead, give it `"family": "skeletons"`; the same goes for the other families. A `remove` is fine in any family's event, because it takes another minion when the villain has none of that kind.

To add an event, copy one of the same family in `events.json`, give it an `id` no other event has, and change it. A drake event that only Naeruhn's quests (or any other dragon's) can meet:

```json
{
  "id": "drake_eggs",
  "title": "Drake eggs",
  "image": "rockslide",
  "kind": "discovery",
  "tags": ["dragon", "treasure"],
  "family": "drakes",
  "bosses": ["dragon"],
  "needs": ["high"],
  "text": "On a ledge above {path} sits a nest with three warm eggs in it.",
  "choices": [
    { "label": "Take the eggs", "tags": ["greed"], "chosen": ["A furious screech answers.", { "copper": 200 }, { "spawn": "fire_drake" }] }
  ],
  "setup": "",
  "aftermath": ""
}
```

To add a new family (say `goblins`): add it under `families` in `pieces.json`, add it to the villains whose quests should use it under `villainFamilies`, and give its events `"family": "goblins"`. To add a new villain: add the name to `villains` in `events.json`, and give them `villainTags` (each on the `tags` list) and `villainFamilies` in `pieces.json`. In `src/config/bosses.ts`, give them a stat block in `BOSSES`, a minion lineup under one of their tags in `MINIONS_BY_TAG` (or they bring the undead lineup), and a picture in `BOSS_PICTURES` if they shouldn't look like the skeleton lord. The loader reports a boss, villain tag or family it doesn't know.

The new events for the new bosses reuse older pictures for now (the heralds use the skeleton herald's picture, for example).

## Aid quests

Aid quests (`src/quests/aid/`) have no villain, so they only meet events with no boss or villain in them (`isAidEvent` in `src/quests/aid/aidEvents.ts`): no `bosses` list (or only `"any"`), no `family`, and no `{villain}` blank anywhere in the event. Their `{place}` is the kingdom in need. To make an event come up on aid quests too, leave those out of it. Their battles are convoy battles and sea fights, not a boss fight, so effects aimed at the boss (`boss`) or its minions (`spawn`, `remove`, `enemyHp`, `enemyAttack`, `fight`) don't change them; `buffNextBattle` still counts at the next convoy battle.

## Effects (rewards and consequences)

A choice's `chosen` list runs one step at a time: plain text is narration, and an object is an effect. Every effect that changes something the player cares about also adds a line to the outcome saying what it did, like "Mira feels stronger for the next fight (+1 STR).", so you don't have to write that line yourself (a short line saying *why* still reads well). The quest screen also shows a "Next battle" line listing everything waiting for the battle at the end of the quest.

| Effect | Example | What it does | Line the player sees |
| --- | --- | --- | --- |
| narration | `"You push on."` or `{ "say": "..." }` | A line of story. | The text, blanks filled. |
| `if` | `{ "if": { "chance": 0.5 }, "then": [...], "else": [...] }` | Runs `then` or `else`. A stat check here is a roll. | Whatever the branch says. |
| `addTag` | `{ "addTag": "wolf_friends" }` | A tag later choices and events can check with `hasTag`. Must be in the `run` tag group. | None. |
| `stat` | `{ "stat": "STR", "add": 2, "to": "voters" }` | A stat change for the rest of the quest (story checks and the battle). | "Mira feels stronger for the rest of the quest (+2 STR)." |
| `buffNextBattle` | `{ "buffNextBattle": "STR", "add": 1, "to": "best_STR" }` | A stat change for the next battle only. Story checks don't see it. Cleared when the battle starts. | "Mira feels stronger for the next fight (+1 STR)." |
| `heal` / `hurt` | `{ "heal": 15, "to": "party" }` | HP now, kept between 1 and max HP. | None (the party list shows HP). |
| `fight` | `{ "fight": "ambush" }` | How the battle starts: `ambush` (enemies first), `headstart` (they lose their first turn), `shield` (half damage on their first turn), `slow` (1 less move on their first turn). An ambush and a head start cancel out. | "The enemies will get the first move in the next battle." |
| `spawn` | `{ "spawn": "bone_hound", "count": 2 }` | Extra enemies of a kind (any kind in `src/config/enemies.ts`). `count` defaults to 1. | "2 more enemies in the next battle (Bone hound ×2)." |
| `remove` | `{ "remove": "skeleton", "count": 1 }` | Fewer enemies: that kind first, then any other minion if the villain brings too few of that kind, so fewer always means fewer. | "One fewer enemy in the next battle." |
| `boss` | `{ "boss": -10 }` | The boss's HP, in percent. | "The Bone Abbot is weakened (-10% HP)." |
| `enemyHp` | `{ "enemyHp": 20 }` | Every minion's HP, in percent (not the boss). | "The enemies ahead are on guard (+20% HP)." |
| `enemyAttack` | `{ "enemyAttack": -10 }` | Every minion's attack and spell power, in percent (not the boss). | "The enemies ahead are shaken (-10% attack)." |
| `gainSupplies` | `{ "gainSupplies": "arrows", "amount": 5 }` | Supplies the party carries: `arrows`, `gunpowder`, `crystals`, `reverence`, `food` or `medicine`. What's left goes back to the kingdom. | "The party gains 5 arrows." |
| `loseSupplies` | `{ "loseSupplies": "gunpowder", "amount": 2 }` | Takes supplies away, never more than the party has. | "The party loses 2 gunpowder." (nothing if it had none) |
| `copper` | `{ "copper": 200 }` | Adds to (or with a negative number, takes from) the quest's reward, never below 0. Paid only if the party comes home. | "The quest’s reward goes up by 200 copper." |
| `ready` | `{ "ready": "ult", "to": "best_STR" }` | Written down, but not used yet: there are no skills or ults in battles yet. | None. |

`to` names who it happens to: `party` (the default), `voters`, `random`, `weakest`, `strongest`, or `best_STR` (and the other stat codes) for whoever is best at that stat.

The loader checks every effect when the game starts: a field the effect doesn't read (often a typo, like `amonut`) or a value it doesn't know (a stat code, enemy kind, supply or fight start) is reported, and the loader test fails.

### Adding a new kind of effect

Each kind of effect is one entry in a table in `src/quests/story/consequences/`: `partyConsequences.ts` (heroes), `battleConsequences.ts` (the next battle) or `rewardConsequences.ts` (supplies and copper). An entry has three parts, kept together:

```ts
/** What it does, in one line. */
myEffect: {
  fields: ['amount'],                              // the other fields it reads; anything else is reported
  check: (step) => needsNumber(step, 'amount'),     // problems with its values (optional)
  run: (step, ctx) => {                             // change ctx.run, and give back the player's line
    ctx.run.reward.copper += numberField(step, 'amount')
    return `Something happened (+${step.amount}).`
  },
},
```

1. Write a failing test in `src/quests/story/consequences/tests/` first.
2. Add the entry. If it changes the next battle, add a field to `NextFight` in `src/quests/story/context.ts`, read it in `src/battle/setup/setup.ts`, add a line for it in `consequences/nextFightSummary.ts`, and make the new field optional with a safe default when it's missing, since saved quests won't have it (bumping `SAVE_VERSION` in `src/core/gameState.ts` instead clears every older save; nothing upgrades old saves).
3. Add a row to the table above, and use it in `events.json`.

Added here, not in Quest: choices where the party helps travellers (the wounded stranger, the merchant stuck in the mud, the lost pilgrims) give the quest the tag `helped_travellers`. A party that comes home with it makes a village grateful for a while (see `src/map/villageMoods.ts`).

Follow-up events, also added here: an event with `"requires": { "hasTag": ... }` only comes after an earlier choice gave the quest that tag, and is six times likelier than usual once it can come (see `src/quests/story/pickEvent.ts`). The four so far: the wolves you fed come back (`wolf_friends`), the skeleton scout reports (`skeleton_scout`), the deserter you spared brings friends (`spared_deserter`), and the merchant you helped pays you back (`helped_merchant`). Their pictures reuse the first event's picture. The merchant's payback has a third choice, a crate of arrows.
