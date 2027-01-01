# Quest kinds: the quests on the quest board

The quest board (the **Quests** tab) offers three kinds of quest, and the **Expeditions** tab offers trips out for one resource. Each kind is one JSON file in this folder, so you can add quests and change rewards without touching any code.

| File | The quests |
| --- | --- |
| `bossQuests.json` | The usual quests: a few event stops, then a battle with a villain (a boss). The board always shows `boardSize` of them, or more while more towns are locked: each locked town always has one usual quest naming it, which opens the town when won (see `src/map/townUnlocks.ts`). |
| `campQuests.json` | While bandits camp on a village's road, a quest to clear them: a usual quest with its own name and a bigger reward. |
| `aidQuests.json` | "[a kingdom] needs aid": carry food and medicine to a kingdom in need, by land, by sea or both. One at a time, no boss. |
| `expeditions.json` | Expeditions (the **Expeditions** tab): a trip for one resource, a few event stops with sites to raid, and a haul event at the end. One card for each resource. |
| `schemas/` | Descriptions of the four files for your editor. You don't need to change these. |
| `templates/` | Starters to copy: `bossQuest.json` (the smallest quest), `bossQuestPinned.json` (a quest that pins its villain, town, stops, reward and toughness) and `expeditionInside.json` (what an expedition site can hold). Each is checked as if pasted in, so it works as it is. |

What happens *at* the stops (the events, their choices and what they do) is in `src/quests/story/data/` (see the README there). The unique heroes' own quests (Noelani, Vairess, Penelope) show on the quest board too, but they are set stories, one file each in `src/uniqueHeroes/quests/data/` (see the README in `src/uniqueHeroes/quests/`).

## How to add one (the short version)

- **A quest on the Quest board:** copy `templates/bossQuest.json` (or `bossQuestPinned.json`) into the `"quests"` list in `bossQuests.json`, with a comma after the quest before it, and change its `name`.
- **Something new inside expedition sites:** copy `templates/expeditionInside.json` into `"insides"` in `expeditions.json` under a new name (like `"goblins": { ... }`), then name it in a site event's `"site"` list (see *Expeditions* below).
- **Then check it:** `npm run check-content` (a few seconds) or `npm test`. Each mistake is one line naming the file, the quest and the field, with a guess at what you meant and what's allowed.

No code changes are needed. Only a new aid quest route needs code (see *Aid quests*).

## Before you start: let your editor help

Every file starts with a `"$schema"` line, so VS Code (or a JetBrains editor) knows its shape: `Ctrl+Space` shows the fields you can add, hovering over a field explains it, and a typo is underlined in red. JSON has no comments, so each file has an `"_about"` line saying what it's for; the game doesn't read it.

## See it and check it

- **Check it:** run `npm run check-content` (just the content, in a few seconds) or `npm test` (where the test *every content file* fails). Either lists every mistake, one line each, naming the file and the place in it, and for a field it doesn't know, a guess at the one meant and every field allowed there:

  ```text
  bossQuests.json, quest 5 ("the drowned crown of {place}"): "stops" needs a whole number of 1 or more, not "four".
  bossQuests.json, quest 6 ("the dragon's hoard"): the villain "Naeruh" isn’t one of the villains in src/quests/story/data/events.json.
  bossQuests.json, quest 7 ("the cursed well of {place}"): unknown field "villian" (did you mean "villain"?); allowed: name, weight, villain, place, stops, reward, challengeRating.
  ```

  It catches a missing field, a number written as words or in quotes, a field the game doesn't read (often a typo, like `"villian"`), empty text, a `{blank}` the name can't use, fewest stops above most stops, a villain that doesn't exist, a route stop that isn't `event`, `convoy` or `sea`, and so on. Every example in this README is checked the same way.
- **See it:** start the game (`npm run dev`) and open the **Quests** tab. New quests are rolled when a place on the board opens up, so a quest you add shows up as the quests already there get taken. (A new game shows a fresh board right away.)

## Boss quests (`bossQuests.json`)

| Field | What it does |
| --- | --- |
| `boardSize` | How many usual quests the board shows at once. While more towns are locked than this, the board shows one usual quest per locked town instead (a new game: 5). Which town a quest opens is picked by the board, not set here. |
| `stops` | `min` and `max`: a quest has between this many stops. The last stop is the battle with the villain; the others are events. |
| `rewardPerStop` | What each stop is worth when the party comes home: `copper` (1,000 copper is 10 bronze), and `experience` for each party member. |
| `challengeRating` | How tough the enemies are on a quest that doesn't say (1 is the usual; see `src/config/challengeRating.ts`). |
| `quests` | The list of quests the board picks from (below). |

### Add a quest

A quest is a name, and `{place}` in it becomes a town. Add a line to the `quests` list (with a comma after the line before it):

```json
{ "name": "the cursed well of {place}" }
```

Everything else is rolled: the villain (from `villains` in `src/quests/story/data/events.json`), the town (from `places` in the same file), the number of stops, and the reward (from the stops).

### A quest that pins things down

A quest can also choose any of these for itself; whatever it leaves out is still rolled:

| Field | What it does | Left out |
| --- | --- | --- |
| `name` | The quest's name. `{place}` is the town. | (must be there) |
| `villain` | The villain at the end, exactly as in `villains` in `events.json` (like `"Naeruhn"`). The events on the way fit that villain. | rolled |
| `place` | The town. | rolled from `places` |
| `stops` | How many stops (the last is the battle). | rolled between `stops.min` and `stops.max` |
| `reward` | `copper` and/or `experience`. Either one left out is worked out from the stops. | from the stops |
| `challengeRating` | How tough the enemies are. | the file's `challengeRating` |
| `weight` | How likely the board is to pick it: `2` is twice as likely as `1`, `0` turns it off. | `1` |

A dragon's quest that always ends with Naeruhn, is a bit longer and tougher, and pays more:

```json
{
  "name": "the dragon's hoard above {place}",
  "villain": "Naeruhn",
  "stops": 6,
  "reward": { "copper": 12000 },
  "challengeRating": 2,
  "weight": 0.5
}
```

A quest for one town, with its own reward:

```json
{ "name": "the drowned saint of {place}", "place": "Saltmere", "villain": "the Grave Admiral", "reward": { "copper": 5000, "experience": 250 } }
```

### A new boss quest for a new villain

A new villain is added in the story files (`villains` in `events.json`, and their tags and minion families in `pieces.json`) and gets a stat block in `src/config/bosses.ts`: see *A new villain* in `src/quests/story/data/README.md`. From then on they can be rolled for any quest. To give them quests of their own, add quests here with `"villain"` set to their name.

### Changing the list changes the rolls

Each quest has its own seed, so a quest on the board always plays out the same way. Adding, removing or reordering quests in the list (or changing a weight) changes which quests are rolled *from then on*; quests already on the board, or under way, stay as they are. (With every weight at 1, the board picks just as it did before weights existed.)

## Bandit camp quests (`campQuests.json`)

| Field | What it does |
| --- | --- |
| `name` | The quest's name. `{village}` becomes the village whose road the camp is on. |
| `rewardBonus` | It pays a usual quest's reward times this: `1.5` is half as much again. |

```json
{
  "$schema": "./schemas/campQuests.schema.json",
  "name": "the bandit camp on the road to {village}",
  "rewardBonus": 1.5
}
```

The rest (villain, stops, the events on the way) is rolled like a usual quest. Coming home clears the camp. How often camps appear is in `src/config/map.ts`.

## Aid quests (`aidQuests.json`)

One aid quest sits on the board at a time. Each needs some food and some medicine; the more it needs, the more it pays, and the tougher the road gets. The kingdom's name is rolled, and the route too once the port town is open (before that, every aid quest goes by `ground`).

| Field | What it does |
| --- | --- |
| `name` | The quest's name. `{kingdom}` becomes the kingdom in need. |
| `everyHours` | Hours between new aid quests (a new one replaces the one waiting). |
| `cargo` | Food and medicine are each rolled from `min` to `max`, in whole `roundTo` (10 gives amounts like 120 or 340). Every `step` more of the two together, above the smallest aid quest, is one **step**. |
| `reward` | `copper` for the smallest aid quest, `copperPerStep` more for each step (1,000,000 copper is 1 gold), and `experiencePerStop` for each party member. |
| `challengeRating` | How tough the enemies are: `base`, and `perStep` more for each step (rounded down, so 0.5 is +1 every 2 steps). |
| `convoyStrength` | How many raiders come at each convoy battle: `base`, and `perStep` more for each step. |
| `pirateRating` | Points of pirate ships at each sea fight (a Skiff costs 1, a Skirmisher 2, a Raider 3): `base`, and `perStep` more for each step. |
| `routes` | `ground`, `naval` and `both`, each with the `label` on its board card and its `stops` in order. |

A route's stops are `"event"` (a story event), `"convoy"` (defend the carts on the road) and `"sea"` (a pirate fight, with your transports from the port). The first stop must be an `"event"`. A longer ground route with three convoy battles:

```json
{ "label": "Ground", "stops": ["event", "convoy", "event", "convoy", "event", "convoy"] }
```

The three routes are built into the game (a sea stop needs your port's ships), so a new route needs code as well as data; their stops and labels are yours to change. Which events an aid quest can meet is up to the events themselves: see *Aid quests* in `src/quests/story/data/README.md`.

## Expeditions (`expeditions.json`)

The **Expeditions** board has one card for each of the seven resources (copper, gunpowder, arrows, magic crystals, reverence, food, medicine). Each card shows the resource, its haul, its stops and its risk; taking one rolls a new card for that resource. There's no timer and it's free, but it takes the quest slot (no quest while a trip is out, and the other way round). Up to 8 heroes go (unique heroes too, ship captains not), at least 1, with all the kingdom's supplies; what's left comes back. Your own character is picked like any other hero and goes only when picked (then if they fall, the trip fails; giving up a fight fails it too).

A card can also go to a **scouting party** instead: 1 to 8 heroes sent without you (never your own character), with the supplies you pick, and nothing is played. It doesn't take the quest slot, up to 3 parties can be out at once, each is away 10 minutes for each stop, and one seeded roll decides how it went when it gets back (a success brings 75% of the card's haul, a close call 35%, a failure nothing, and the heroes of a failed party rest 30 minutes). Every number is in `src/config/scoutingParties.ts`; the rules are in `src/quests/expeditions/scouting/`.

A trip is `stops.min` to `stops.max` stops, all events and no boss. The last stop is a haul event for its resource (an event with `"haulFor"` in `src/quests/story/data/events.json`). At a site (an event with a `"site"` list) the party can scout ahead, go in and fight, sneak past or leave it (see *Expeditions* in `src/quests/story/data/README.md`). Coming home, the haul goes to the kingdom's store like a convoy (a copper haul goes to your money), and each party member gets `experiencePerStop` for each stop. Nothing else comes home: no reward copper, no loot, and no town opens. A lost fight fails the trip: no haul.

The haul is the resource's `haulPerStop` × the stops × the risk's `haulTimes`, and then grows (or shrinks) by every percent the trip earned: a won fight's bonus, half a site's bonus for sneaking past, and the events' `haul` effects.

| Field | What it does |
| --- | --- |
| `stops` | `min` and `max`: a trip has between this many stops. The last is the haul event. |
| `experiencePerStop` | Experience for each party member, for each stop, when the trip comes home. |
| `forResourceBoost` | An event whose `"expeditionFor"` names the trip's resource is this many times likelier. |
| `fightBonusPercent` | The haul grows by this percent for a won fight that names no `"bonus"` of its own (a site's own bonus is in `insides`). |
| `wisdom` | The party's best Wisdom that shows a `hint` of what's inside a site, and the Wisdom that also shows roughly how many (`count`). |
| `risks` | `low`, `medium` and `high`: each with the `label` on its card, `haulTimes` (the haul times this) and `challengeRating` (how tough its enemies are). Each card rolls one. |
| `resources` | One for each resource: the card's `title`, its `haulPerStop` (copper is money: 1,000 copper is 10 bronze), and its `scoutingLine`: one line about the place for the letter a scouting party sends when it gets back (see `src/quests/expeditions/scouting/`). |
| `insides` | What a site can hold, by name (sites name these in their `"site"` list): the `foe` (for "You beat the wraiths!"), the `hint` a wise party reads, the `bonusPercent` the haul grows by for beating them (or, with nobody inside, for just going in; half for sneaking past), and the `enemies`. |
| `roughCounts` | The words for roughly how many enemies a site holds: up to `atMost` enemies are `words`, from fewest up. |
| `leaveIt` | The "Leave it" choice every site gets at the end: its `label` and the `text` the player reads. |

An enemy in `insides` is a `kind` from `src/config/enemies.ts` and a `count`: a whole number, `[least, most]` rolled between them, or left out for 1. It can also have its own `name`, and `hpPercent` and `attackPercent` to make it tougher or weaker. A tougher drake leading a brood of one or two:

```json
{
  "foe": "the fire drakes",
  "hint": "Scorch marks blacken the stones: something in there breathes fire.",
  "bonusPercent": 50,
  "enemies": [
    { "kind": "fire_drake", "name": "Old fire drake", "hpPercent": 60, "attackPercent": 30 },
    { "kind": "fire_drake", "count": [1, 2] }
  ]
}
```

The insides so far: `dragon` (fire drakes), `ghosts` (wraiths), `bandits`, `spiders` (2 to 3 giant spiders, whose bite poisons) and `empty`.

To add a new kind of site, say goblins: add `"goblins": { ... }` under `insides` like the one above, then name it in a site event's list, like `"site": [{ "inside": "goblins", "weight": 2 }, { "inside": "empty", "weight": 1 }]`. A copy-paste cave is in *Expeditions* in `src/quests/story/data/README.md`.

## For programmers

- The files are read and checked once when the game starts by `src/quests/kinds/questKinds.ts` (one reader per kind: `bossQuestKind.ts`, `campQuestKind.ts`, `aidQuestKind.ts`, `expeditionKind.ts`, all built on `jsonReader.ts`). The expeditions' rules are in `src/quests/expeditions/` (`expeditionTypes.ts` lists its files). `src/config/quests.ts` and `src/config/aidQuests.ts` pass the numbers on under their old names (`QUEST_BOARD_SIZE`, `AID_CARGO_MIN` and so on).
- A quest is rolled by `rollQuestOffer` in `src/quests/questBoard.ts`: villain, town, which quest (by weight), stops, seed, in that order, and then whatever the quest pins down replaces what was rolled. The dice roll the same either way, so pinning things down never changes later rolls.
- A new field in a file: read it in that kind's reader (with a test in `tests/kindReaders.test.ts` for its mistakes first), add it to the file's schema in `schemas/`, and add it to this README.
- `kindSnippets.ts` checks one snippet (a quest, a camp quest file, an aid route or a site's insides) as if pasted into the real file: this README's examples (`tests/readmeExamples.test.ts`) and the starters in `templates/` (by the content report, `src/contentCheck/contentReport.ts`, which `npm run check-content` prints) are checked with it. Unknown fields get their "did you mean" guess and allowed list from `JsonReader.onlyFields` (`jsonReader.ts`).
