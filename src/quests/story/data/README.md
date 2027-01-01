# Quest events (story content)

Every usual quest is a few **stops** and a battle at the end. Each stop is an **event**: a little scene with a picture, some text and 1 to 4 **choices**. Picking a choice runs its **outcome**: lines of story and **effects** (heal the party, make the next battle harder, add copper to the reward, and so on).

All of it is plain data in two files in this folder. You can add events without touching any code.

| File | What's in it |
| --- | --- |
| `events.json` | Every event, the town names (`places`) and the villains at the end of the quests (`villains`). |
| `pieces.json` | The tags you may use, the locations events happen in (forest, river, graveyard...), the shared choices every fitting event gets (like "Leave it be"), and each villain's tags and minion families. |
| `schemas/` | Descriptions of both files for your editor (see below). You don't need to change these. |

The quests themselves (their names, stops and rewards) are in `src/quests/kinds/data/` (see the README there).

## How to add one (the short version)

1. Copy a starter from `templates/` and paste it at the end of its list (with a comma after the one before it):
   - `templates/event.json`: a quest event, into `"events"` in `events.json`;
   - `templates/expeditionSite.json`: an expedition site (a cave to raid), into `"events"` too;
   - `templates/sharedChoice.json`: a choice every fitting event gets, into `"rules"` in `pieces.json`;
   - `templates/location.json`: a new place for events to happen, into `"locations"` in `pieces.json`.
2. Give it an `id` nothing else has, and change the words.
3. Run `npm run check-content` (a few seconds) or `npm test`. Each mistake is one line naming the file, the piece and the place in it, like `events.json, event "my_new_event", choice 1 ("Mend the wheel"), chosen[0].then[1]: ...` (`chosen[0]` is the first step of the choice's outcome, `then[1]` the second step of that `if`'s `then`), with a guess at the word you meant and every word allowed there.

Nothing else needs changing, not even for a new location or a new minion family (add it to `families` in `pieces.json`). A new villain also needs a stat block in `src/config/bosses.ts` (see *A new villain*). The starters are checked too, so they always work as they are.

## Before you start: let your editor help

Open the folder in VS Code (or a JetBrains editor). Both files start with a `"$schema"` line, so the editor knows their shape:

- press `Ctrl+Space` inside an event or a choice to see every field it can have, and inside an effect to see every effect;
- hover over a field to read what it does;
- a typo (`"forbid"` instead of `"forbids"`, `"amonut"`, a stat code that doesn't exist) is underlined in red.

## See it and check it

- **Check it:** run `npm run check-content` (just the content, in a few seconds) or `npm test` (where the test *every content file* fails). Either lists every mistake, one line each, naming the file, the event, the choice and the place in it, with a guess at the word meant and what's allowed:

  ```text
  events.json, event "drake_eggs", choice 1 ("Take the eggs"), chosen[1]: effect "gainSupplies" has an unknown field "amonut" (did you mean "amount"?); allowed: gainSupplies, amount
  events.json, event "lost_lamb": the picture "lamb" isn’t in public/art/events/ (it needs a file named lamb.png)
  events.json, event "lost_lamb", tags[0]: unknown tag "beest" (did you mean "beast"?); allowed: road, travelled, open, ...
  ```

  An event with a mistake is left out of the game until it's fixed, so one broken event can't break a quest.
- **See it:** start the game (`npm run dev`), sign in as an admin, and open **Info > Encyclopedia > Quest events**. Every event is listed there with its picture, its choices and what each one does. (Only admins see that section, since it gives away what every choice does.)

The test catches: a field the game doesn't read (often a typo), a value of the wrong type (a number written in quotes, a single word where a list goes), empty text, an unknown tag, effect, condition, target, stat, supply, enemy kind or `{blank}`, a picture that isn't in `public/art/events/`, two events with the same `id`, a twin group with only one event, an event no quest can ever meet (no villain's quests fit it, or it needs a tag no choice gives), more than 4 choices, and an event that fits no location. Every example in this README is checked the same way.

## Add a new event

1. Open `events.json`. Events are in the `"events": [ ... ]` list.
2. Copy the example below and paste it into the list (put a comma between it and the event before it).
3. Give it an `id` no other event has (lower case, with `_` for spaces).
4. Change the words. Run `npm test`. Look at it in **Info > Encyclopedia > Quest events**.

The simplest event: one choice, a line of story, and a heal.

```json
{
  "id": "quiet_spring",
  "title": "A quiet spring",
  "image": "wishing_well",
  "kind": "discovery",
  "tags": ["holy"],
  "needs": ["wild"],
  "text": "Clear water bubbles up between the stones {spot}. It tastes of iron and cold mornings.",
  "setup": "",
  "aftermath": "",
  "choices": [
    {
      "label": "Drink and rest",
      "tags": ["cautious"],
      "chosen": ["{voters} drink deep and sit a while.", { "heal": 10, "to": "party" }]
    }
  ]
}
```

What the fields mean (only `id`, `title`, `text` and `choices` must be there; the rest have sensible defaults):

| Field | What it does | Left out |
| --- | --- | --- |
| `id` | A name no other event has. | (must be there) |
| `title` | The heading on the quest screen. | (must be there) |
| `text` | What the party finds. Can use blanks like `{spot}` (see *Blanks*). | (must be there) |
| `choices` | 1 to 4 choices (see *Choices*). | (must be there) |
| `image` | A picture from `public/art/events/`, without `.png`: `"wolves"` is `wolves.png`. `""` for none. | no picture |
| `kind` | `"obstacle"` must be dealt with; a `"discovery"` can be left alone (it gets a "Leave it be" choice by itself). | `"obstacle"` |
| `tags` | What's in it, like `["beast"]` or `["holy", "treasure"]`. Every tag must be on the `tags` list in `pieces.json`. | none |
| `needs` | Location tags the place must have: `["water"]` only happens by a river, the coast or a marsh. | any place |
| `forbids` | Location tags the place must not have. | none |
| `weight` | How likely it is: `2` is twice as likely as `1`, `0` turns the event off. | `1` |
| `setup` | A line about what the party notices, shown before the choices. `""` for none. | none |
| `aftermath` | A line shown after the outcome, whatever was chosen. `""` for none. | none |
| `requires` | The event only comes up when this condition holds (see *Every condition*). | always can |
| `twin` | Look-alike events share a twin group; a quest meets one of each group (see *Twin versions*). | no twins |
| `bosses` | Which villains' quests it's for (see *Which bosses an event is for*). | any boss |
| `family` | The minion family it's about, like `"skeletons"` (see *Which bosses an event is for*). | no family: every villain, and aid quests too |
| `site` | Expeditions only: the event is a site, and this is what could be inside it (see *Expeditions*). | not a site |
| `haulFor` | Expeditions only: the haul event at the last stop of a trip for this resource, like `"copper"` (see *Expeditions*). | not a haul event |
| `expeditionFor` | On an expedition for one of these resources, like `["copper", "crystals"]`, the event is likelier (see *Expeditions*). | no resource |
| `mood`, `timeOfDay` | Not used yet (they come from n's Godot game Quest). | |

The locations and their tags (from `pieces.json`):

| Location | Tags |
| --- | --- |
| road | `road`, `travelled`, `open` |
| forest | `wild`, `trees`, `cover` |
| pass | `high`, `rocky`, `wild`, `cover` |
| river | `water`, `crossing`, `travelled`, `cover` |
| coast | `sea`, `water`, `open`, `rocky` |
| village | `settlement`, `travelled`, `cover`, `has_entrance` |
| graveyard | `graves`, `holy_ground`, `has_entrance`, `cover` |
| ruins | `castle`, `holy_ground`, `has_entrance`, `open`, `rocky` |
| marsh | `wild`, `water`, `cover` |
| catacombs | `underground`, `dark`, `graves`, `has_entrance`, `cover` |

## Choices

A choice is a button. Its fields:

| Field | What it does |
| --- | --- |
| `label` | The button's words, like `"Help them"`. |
| `tags` | How the choice goes about it: the first is its main approach, like `["mercy"]`, `["sneaky"]` or `["greed", "bold"]` (the `approach` group in `pieces.json`). |
| `requires` | The button only shows when this condition holds, like needing Faith 5 (see *Every condition*). |
| `chosen` | What happens, in order: plain text is a line of story, and `{ ... }` is an effect (see *Every effect*). |
| `outvoted` | For multiplayer later; it never runs in single player. You can leave it out. |

Most effects add a line saying what they did ("Mira feels stronger for the next fight (+1 STR)."), so you don't need to write that yourself; a short line saying *why* still reads well.

## An event with a stat check

There are two kinds of stat check:

- A choice with `"requires": { "stat": "FAI", "atLeast": 5 }` only **shows** when someone in the party has Faith 5 or more. It's a sure thing.
- An `if` with a stat check inside `chosen` is a **dice roll**: the party's best at that stat rolls. At exactly the needed stat it passes 60% of the time, 10% more for each point over and 10% less for each point under, never below 5% or above 95% (the numbers are in `src/config/quests.ts`).

```json
{
  "id": "fallen_tree",
  "title": "A fallen tree",
  "image": "rockslide",
  "kind": "obstacle",
  "tags": ["weather"],
  "needs": ["trees"],
  "text": "A storm-felled oak lies across {path}, as thick as a cart is wide.",
  "setup": "",
  "aftermath": "",
  "choices": [
    {
      "label": "Heave it aside",
      "tags": ["bold"],
      "chosen": [
        {
          "if": { "stat": "STR", "atLeast": 6 },
          "then": ["{best_STR} sets a shoulder to it and the oak rolls away.", { "buffNextBattle": "STR", "add": 1, "to": "best_STR" }],
          "else": ["It doesn't move. Backs ache all the way round.", { "hurt": 5, "to": "party" }]
        }
      ]
    },
    {
      "label": "Pray for the oak and climb over",
      "tags": ["holy"],
      "requires": { "stat": "FAI", "atLeast": 5 },
      "chosen": ["{best_FAI} says a word for the old tree, and the climb is easy.", { "stat": "FAI", "add": 1, "to": "best_FAI" }]
    }
  ]
}
```

`{best_STR}` is filled with the name of whoever in the party has the most Strength. `"to": "best_STR"` gives the effect to that same person.

## A coin flip

`{ "chance": 0.5 }` is true half of the time (`0.25` a quarter of the time). It uses the quest's own dice, so the same quest with the same choices always lands the same way.

```json
{
  "id": "two_bridges",
  "title": "Two bridges",
  "image": "bridge",
  "kind": "obstacle",
  "tags": ["guarded"],
  "needs": ["crossing"],
  "text": "Two rope bridges cross the gorge {spot}. Both look old. One looks older.",
  "setup": "",
  "aftermath": "",
  "choices": [
    {
      "label": "Trust your luck",
      "tags": ["bold"],
      "chosen": [
        {
          "if": { "chance": 0.5 },
          "then": ["The bridge holds, and you find a dropped purse on the far side.", { "copper": 300 }],
          "else": ["A rope snaps. Everyone makes it, but the arrows don't.", { "loseSupplies": "arrows", "amount": 5 }]
        }
      ]
    }
  ]
}
```

## An event that changes the battle

Random events don't start a battle of their own: every usual quest ends in one battle against its villain, and events change that battle. A choice can bring more enemies (`spawn`), fewer (`remove`), change who moves first (`fight`), weaken or strengthen the boss (`boss`, in percent) or its minions (`enemyHp`, `enemyAttack`), or buff the heroes for it (`buffNextBattle`). The quest screen shows a "Next battle" line listing everything waiting for it.

```json
{
  "id": "war_drums",
  "title": "War drums",
  "image": "watchtower",
  "kind": "obstacle",
  "tags": ["undead", "guarded"],
  "family": "skeletons",
  "needs": ["high"],
  "text": "Drums echo off the rocks {spot}. Skeletons are mustering for {villain}.",
  "setup": "",
  "aftermath": "",
  "choices": [
    {
      "label": "Smash the drums",
      "tags": ["brave"],
      "chosen": ["The drums go quiet, but their drummers come for you.", { "spawn": "skeleton", "count": 2 }, { "boss": -10 }]
    },
    {
      "label": "Sneak past in the {cover}",
      "tags": ["sneaky"],
      "chosen": ["Nobody sees you go.", { "fight": "headstart" }]
    },
    {
      "label": "Wait for them to march off",
      "tags": ["cautious"],
      "chosen": ["Half of them leave. The other half stay angry.", { "remove": "skeleton", "count": 1 }, { "enemyAttack": 10 }]
    }
  ]
}
```

Because the drummers are skeletons, the event says `"family": "skeletons"`, so it only comes up for villains whose quests use skeletons (not Dr Warmachine, who only has automatons).

## Tags and branches (follow-up events)

A choice can leave a hidden note on the quest with `{ "addTag": "..." }`. Later events and choices can check it with `{ "hasTag": "..." }`:

- an event with `"requires": { "hasTag": "helped_merchant" }` only comes up after a choice gave that tag, and is then six times likelier than usual (a **follow-up**);
- a choice with `"requires": { "hasTag": "wolf_friends" }` only shows after the wolves were fed.

These tags must be in the `run` group of `tags` in `pieces.json`. To make a new one, add a line there, like `"lost_lamb": "the party carried a lost lamb"`. A tag no choice ever gives would make its follow-up impossible to meet, so the test reports it.

The two events below go together: the first gives the tag, the second can only come after it.

```json
[
  {
    "id": "lost_lamb",
    "title": "A lost lamb",
    "image": "orchard",
    "kind": "discovery",
    "tags": ["beast", "needs_help"],
    "needs": ["wild"],
    "text": "A lamb bleats {spot}, far from any flock.",
    "setup": "",
    "aftermath": "",
    "choices": [
      { "label": "Carry it along", "tags": ["mercy"], "chosen": ["{voters} take turns carrying it.", { "addTag": "helped_travellers" }] }
    ]
  },
  {
    "id": "grateful_shepherd",
    "title": "A grateful shepherd",
    "image": "orchard",
    "kind": "discovery",
    "tags": ["person"],
    "needs": ["travelled"],
    "requires": { "hasTag": "helped_travellers" },
    "text": "A shepherd runs up {spot}, crying with joy at the sight of the lamb.",
    "setup": "",
    "aftermath": "",
    "choices": [
      { "label": "Hand it back", "tags": ["mercy"], "chosen": ["She presses a little silver on you.", { "copper": 150 }] },
      { "label": "Ask for supplies instead", "tags": ["cautious"], "chosen": ["She fills your packs.", { "gainSupplies": "food", "amount": 5 }] }
    ]
  }
]
```

Branches can also go inside one choice: an `if` can hold another `if` in its `then` or `else`, as deep as you like. (`helped_travellers` is a real tag: a party that comes home with it makes a village grateful for a while; see `src/map/villageMoods.ts`.)

The follow-ups so far: the wolves you fed come back (`wolf_friends`), the skeleton scout reports (`skeleton_scout`), the deserter you spared brings friends (`spared_deserter`), and the merchant you helped pays you back (`helped_merchant`).

## Twin versions

Two events can be versions of one scene (a hermit in the forest, and the same hermit by the river). Give both the same `twin`, and a quest meets at most one of them. A twin group needs two events or more.

```json
[
  {
    "id": "toll_bridge_day",
    "title": "The toll bridge",
    "image": "troll_toll",
    "kind": "obstacle",
    "tags": ["person", "guarded"],
    "needs": ["crossing"],
    "twin": "toll_bridge",
    "text": "A bored guard {spot} wants five copper a head to cross.",
    "setup": "",
    "aftermath": "",
    "choices": [{ "label": "Pay up", "tags": ["cautious"], "chosen": ["You pay.", { "copper": -20 }] }]
  },
  {
    "id": "toll_bridge_night",
    "title": "The toll bridge at night",
    "image": "troll_toll",
    "kind": "obstacle",
    "tags": ["person", "guarded"],
    "needs": ["crossing"],
    "twin": "toll_bridge",
    "text": "The guard {spot} is asleep in the booth.",
    "setup": "",
    "aftermath": "",
    "choices": [{ "label": "Tiptoe across", "tags": ["sneaky"], "chosen": ["Not a snore missed.", { "fight": "headstart" }] }]
  }
]
```

## Every effect

Each line of a choice's `chosen` list is one step. Copy the example and change the numbers.

| Effect | Example | What it does |
| --- | --- | --- |
| narration | `"You push on along {path}."` | A line of story, blanks filled in. |
| `say` | `{ "say": "The wind drops." }` | The same as a plain line of story. |
| `if` | `{ "if": { "chance": 0.5 }, "then": ["Heads."], "else": ["Tails."] }` | Runs `then` when the condition holds, else `else` (which can be left out). A stat check inside is a dice roll. |
| `addTag` | `{ "addTag": "wolf_friends" }` | A hidden note later events and choices can check with `hasTag` (must be in the `run` tag group). |
| `stat` | `{ "stat": "STR", "add": 2, "to": "voters" }` | A stat change for the rest of the quest (story checks and the battle). |
| `buffNextBattle` | `{ "buffNextBattle": "STR", "add": 1, "to": "best_STR" }` | A stat change for the next battle only. Story checks don't see it. |
| `heal` | `{ "heal": 15, "to": "party" }` | HP back now, never above most HP. |
| `hurt` | `{ "hurt": 5, "to": "random" }` | HP lost now, never below 1. |
| `fight` | `{ "fight": "ambush" }` | How the battle starts: `ambush` (enemies first), `headstart` (they lose their first turn), `shield` (half damage on their first turn), `slow` (1 less move on their first turn). An ambush and a head start cancel out. |
| `spawn` | `{ "spawn": "bone_hound", "count": 2 }` | More enemies of a kind (any kind in `src/config/enemies.ts`). `count` is 1 when left out. |
| `remove` | `{ "remove": "skeleton", "count": 1 }` | Fewer enemies: that kind first, then any other minion, so fewer always means fewer. |
| `boss` | `{ "boss": -10 }` | The boss's HP, in percent: `-10` is 10% less. |
| `enemyHp` | `{ "enemyHp": 20 }` | Every minion's HP, in percent (not the boss). |
| `enemyAttack` | `{ "enemyAttack": -10 }` | Every minion's attack and spell power, in percent (not the boss). |
| `gainSupplies` | `{ "gainSupplies": "arrows", "amount": 5 }` | Supplies the party carries: `arrows`, `gunpowder`, `crystals`, `reverence`, `food` or `medicine`. What's left goes back to the kingdom. |
| `loseSupplies` | `{ "loseSupplies": "gunpowder", "amount": 2 }` | Takes supplies away, never more than the party has. |
| `copper` | `{ "copper": 200 }` | Adds to the quest's reward (a minus number takes away, never below 0). Paid only if the party comes home (an expedition pays no reward copper: its haul is the reward). |
| `ready` | `{ "ready": "ult", "to": "best_STR" }` | Written down but not used yet (there are no skills or ults in battles yet). |
| `battle` | `{ "battle": "site", "ambush": true }` | Expeditions only: a fight at this stop, which starts when the player presses Continue. `"site"` fights what's inside the site (nobody inside: the site's bonus at once); a list like `[{ "kind": "bandit", "count": 2 }]` fights those (each can have `name`, `hpPercent`, `attackPercent`; add `"foe"` and `"bonus"`). `"ambush": true`: the enemies move first. `"ready": true`: they lose their first turn. Winning raises the haul by the bonus; losing fails the trip. |
| `haul` | `{ "haul": 20 }` | Expeditions only: the haul grows by this percent (a minus number shrinks it). |
| `scout` | `{ "scout": true }` | Expeditions only: shows exactly what's inside the site and how many, and marks it scouted. Continue shows the site again, with its `{ "scouted": true }` choices. |
| `sneak` | `{ "sneak": true }` | Expeditions only: slips past what's inside, for half the site's bonus and no fight. |

### Who it happens to (`to`)

`"to"` says who an effect happens to; conditions use the same names in `"who"`. Left out, it's the whole party.

| `to` | Who |
| --- | --- |
| `party` | Everyone. |
| `voters` | Everyone who picked the choice: in single player, everyone. |
| `you` | The same as `party` for now. |
| `nonvoters` | Nobody in single player (it's for multiplayer). |
| `random`, `random_voter` | One person, picked by the quest's dice. |
| `weakest` | Whoever has the least HP left (as a share of their most HP). |
| `strongest` | Whoever has the most Strength. |
| `best_STR`, `best_DEF`, `best_AGI`, `best_FAI`, `best_INT`, `best_WIS` | Whoever is best at that stat. |

Stat codes: `STR` Strength, `DEF` Toughness, `AGI` Agility, `FAI` Faith, `INT` Intelligence, `WIS` Wisdom.

## Every condition

Conditions go in `"requires"` (on an event or a choice) and in `"if"`.

| Condition | Example | True when |
| --- | --- | --- |
| `stat` | `{ "stat": "FAI", "atLeast": 5 }` | Someone (in `who`, the party when left out) has the stat at least `atLeast` and at most `atMost` (either can be left out). Inside an `if`, one with `atLeast` (and no `atMost`) is a dice roll instead. |
| `statChance` | `{ "statChance": "AGI", "base": 0.2, "perPoint": 0.08, "who": "voters" }` | A dice roll: `base` + `perPoint` × the best value of that stat. |
| `chance` | `{ "chance": 0.5 }` | A coin flip that's true this share of the time. |
| `hasTag` | `{ "hasTag": "wolf_friends" }` | An earlier choice this quest gave the tag (with `addTag`). |
| `scouted` | `{ "scouted": true }` | Expeditions only: this stop's site was scouted (`false`: not yet). |
| `siteIs` | `{ "siteIs": "dragon" }` | Expeditions only: this stop's site holds this (a name from `insides` in `src/quests/kinds/data/expeditions.json`). |
| `party` | `{ "party": 3 }` | The party has at least this many members. |
| `all` | `{ "all": [{ "stat": "FAI", "atLeast": 5 }, { "party": 2 }] }` | Every condition in the list holds. |
| `any` | `{ "any": [{ "stat": "STR", "atLeast": 6 }, { "stat": "AGI", "atLeast": 6 }] }` | At least one condition in the list holds. |
| `not` | `{ "not": { "hasTag": "wolf_friends" } }` | The condition inside doesn't hold. |
| `votes` | `{ "votes": 2 }` | At least this many picked the choice (the whole party, in single player). |
| `share` | `{ "share": 0.5 }` | Always true in single player (for multiplayer). |
| `unanimous` | `{ "unanimous": true }` | Always true in single player (for multiplayer). |

## Blanks

Words in curly brackets are filled in when the event happens:

| Blank | Filled with |
| --- | --- |
| `{spot}`, `{path}`, `{cover}` | Words from the location, like "beside the old mill", "the forest path", "the brambles". |
| `{place}` | The quest's town (or the kingdom in need, on an aid quest). |
| `{villain}` | The quest's villain, like "the Bone Abbot". |
| `{voters}`, `{voter}` | The party's names ("Mira and Bram"). |
| `{best_STR}` and the other stat codes | The name of whoever is best at that stat. |

## Which bosses an event is for

Every usual quest has a villain (the boss at the end). Two optional fields on an event say which villains' quests it can come up in (the rules are in `src/quests/story/forVillain.ts`):

- `bosses`: a list of villain names (`"Naeruhn"`), villain tags (`"dragon"`, from `villainTags` in `pieces.json`), or `"any"`. Leave it out for any boss.
- `family`: the minion family the event is about. The families are listed under `families` in `pieces.json`: `skeletons`, `automatons`, `golems`, `drakes` and `thralls` (the Lich of Ehramast's risen dead). Leave it out when the event has no minions in it (a shrine, a beggar): it then suits every villain.

Each villain lists the families their quests use under `villainFamilies` in `pieces.json`. A villain who isn't listed uses `skeletons`.

| Villain | Families |
| --- | --- |
| The six undead and troll villains | `skeletons` |
| Dr Warmachine (`machines`) | `automatons` (no skeleton events) |
| Naeruhn (`dragon`) | `skeletons`, `golems`, `drakes` |
| Lich of Ehramast (`undead`, `lich`) | every family: `skeletons`, `automatons`, `golems`, `drakes`, `thralls` |

An event comes up only when both fit. A softer nudge: an event whose `tags` or `needs` share a tag with the villain's `villainTags` is three times likelier in that villain's quests, but can still come up in others (`VILLAIN_FIT_BOOST` in `src/quests/story/pickEvent.ts`).

If an event's text or its `spawn` effects bring skeletons or other undead, give it `"family": "skeletons"`; the same goes for the other families. A `remove` is fine in any family's event, because it takes another minion when the villain has none of that kind.

A drake event that only Naeruhn's quests (or any other dragon's) can meet:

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

- For one boss only: `"bosses": ["Dr Warmachine"]` (the name exactly as in `villains`).
- For every boss of a kind: a villain tag, like `"bosses": ["dragon"]` or `["lich"]`.
- For any boss: leave out both `bosses` and `family`.

To add a new family (say `goblins`): add it under `families` in `pieces.json`, add it to the villains whose quests should use it under `villainFamilies`, and give its events `"family": "goblins"`.

## Aid quests

Aid quests (`src/quests/aid/`) have no villain, so they only meet events with no boss or villain in them (`isAidEvent` in `src/quests/aid/aidEvents.ts`): no `bosses` list (or only `"any"`), no `family`, and no `{villain}` blank anywhere in the event (and no expedition site or haul event, see *Expeditions*). Their `{place}` is the kingdom in need. To make an event come up on aid quests too, leave those out of it. Their battles are convoy battles and sea fights, not a boss fight, so effects aimed at the boss (`boss`) or its minions (`spawn`, `remove`, `enemyHp`, `enemyAttack`, `fight`) don't change them; `buffNextBattle` still counts at the next convoy battle.

## Expeditions

Expeditions (the **Expeditions** tab, `src/quests/expeditions/`) are trips out for one resource. Their numbers (stops, haul, risks, what a site can hold) are in `src/quests/kinds/data/expeditions.json` (see the README there). Like aid quests they have no villain, so at their stops they meet the events with no boss or villain in them, plus two kinds of event only an expedition meets:

- **Site events** (a cave, an old mine, a ruined tower...) have a `site` list: what could be inside, each a name from `insides` in `expeditions.json` with a `weight`. What's inside is rolled in secret when the event comes up. A party with Wisdom 5 or more reads a hint of it in the event's setup line, and with Wisdom 8 or more roughly how many too (`wisdom` in `expeditions.json`). Every site gets a **Leave it** choice at the end by itself, which changes nothing.
- **Haul events** have a `haulFor`: the last stop of a trip for that resource is one of its haul events. Their choices can raise or lower the haul with `haul`, or start a fight with `battle`.

`expeditionFor` on any of them (or on a usual event with no villain) makes it three times likelier on a trip for those resources (`forResourceBoost`). The effects `battle`, `haul`, `scout` and `sneak` and the conditions `scouted` and `siteIs` only work in expedition events (`npm test` reports them anywhere else); `scout`, `sneak`, `{ "battle": "site" }`, `scouted` and `siteIs` need a `site`.

The sites so far: a cave, an old mine, a ruined tower, a flooded crypt, an abandoned camp, a watched pass, a wreck on the rocks (`shipwreck`, scouted with a Wisdom roll: reading the tide lines) and a web-choked hollow (`web_hollow`, often full of giant spiders). The haul events: one or more for each resource, like `haul_crystal_grotto` and `lightning_ridge` for crystals.

A cave to copy: scout ahead (an Agility roll: on a fail the party is spotted and fights an ambush), or go in; once scouted, go in ready (the enemies lose their first turn) or sneak past (another Agility roll, for half the site's bonus). Four choices is the most an event can have, which is why "Go in" and "Scout ahead" hide once the site is scouted.

```json
{
  "id": "expedition_echo_cave",
  "title": "An echoing cave",
  "image": "rockslide",
  "kind": "discovery",
  "tags": ["treasure", "guarded"],
  "needs": ["rocky"],
  "text": "A cave mouth opens {spot}, and every step you take echoes far inside.",
  "site": [{ "inside": "bandits", "weight": 2 }, { "inside": "ghosts", "weight": 1 }, { "inside": "empty", "weight": 1 }],
  "expeditionFor": ["copper", "crystals"],
  "choices": [
    {
      "label": "Scout ahead",
      "tags": ["scout", "cautious"],
      "requires": { "scouted": false },
      "chosen": [{ "if": { "stat": "AGI", "atLeast": 5 }, "then": ["{best_AGI} creeps in and looks.", { "scout": true }], "else": ["The echo gives you away.", { "battle": "site", "ambush": true }] }]
    },
    { "label": "Go in", "tags": ["bold"], "requires": { "scouted": false }, "chosen": ["You walk in.", { "battle": "site" }] },
    { "label": "Go in ready", "tags": ["brave"], "requires": { "scouted": true }, "chosen": ["You go in knowing what waits.", { "battle": "site", "ready": true }] },
    {
      "label": "Sneak past",
      "tags": ["sneaky"],
      "requires": { "scouted": true },
      "chosen": [{ "if": { "stat": "AGI", "atLeast": 5 }, "then": ["You slip by and fill your packs.", { "sneak": true }], "else": ["The echo gives you away.", { "battle": "site", "ambush": true }] }]
    }
  ]
}
```

A haul event for food, with a set fight on one of its choices:

```json
{
  "id": "haul_boar_wood",
  "title": "The boar wood",
  "image": "orchard",
  "kind": "discovery",
  "tags": ["beast"],
  "text": "Acorns lie thick under the oaks {spot}, and a band of poachers is camped among them.",
  "haulFor": "food",
  "choices": [
    { "label": "Gather acorns", "tags": ["cautious"], "chosen": ["You fill every sack you have.", { "haul": 10 }] },
    { "label": "Chase the poachers off", "tags": ["brave"], "chosen": ["The poachers draw their knives.", { "battle": [{ "kind": "bandit", "count": 2 }, { "kind": "bandit_archer" }], "foe": "the poachers", "bonus": 30 }] }
  ]
}
```

## A new villain (a new boss)

1. Add the name to `villains` in `events.json`, exactly as it should read ("the Bone Abbot" reads "the Bone Abbot fights back").
2. In `pieces.json`, give them `villainTags` (each tag on the `tags` list) and `villainFamilies`.
3. In `src/config/bosses.ts`, give them a stat block in `BOSSES`, a minion lineup under one of their tags in `MINIONS_BY_TAG` (or they bring the undead lineup), and a picture in `BOSS_PICTURES` if they shouldn't look like the skeleton lord.
4. Run `npm run check-content` (or `npm test`): it reports a villain with no stat block, a stat block for no villain, and an unknown boss, villain tag or family.

They now turn up at the end of the usual quests. To give them quests of their own (a quest that always ends with them), see `src/quests/kinds/data/README.md`.

## Shared choices, locations and tags (`pieces.json`)

- **Shared choices** (`rules`): a choice any event gets when its scene fits. The scene is the event's `tags`, its `kind` and its location's tags. `"needs": ["discovery"]` gives "Leave it be" to every discovery; `"needs": ["obstacle", "cover"]` gives "Slip through the {cover}" to obstacles in places with cover. A shared choice has a choice's fields plus `id`, `needs` and `forbids`.
- **Locations**: each has an `id`, `tags`, a `weight` and `words` for `{spot}`, `{path}` and `{cover}` (each a list; one is picked).
- **Tags**: every tag used anywhere must be on the `tags` list, in a group (`location`, `thing`, `kind`, `approach`, `run`), with a few words on what it means.

## For programmers: adding a new kind of effect or condition

Each kind of effect is one entry in a table in `src/quests/story/consequences/`: `partyConsequences.ts` (heroes), `battleConsequences.ts` (the next battle), `rewardConsequences.ts` (supplies and copper) or `expeditionConsequences.ts` (an expedition's haul, site and fights). An entry has three parts, kept together:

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
3. Add it to `schemas/events.schema.json` (an `effect_myEffect` definition and a line in `effect`'s `anyOf`); `tests/storySchema.test.ts` fails until you do.
4. Add a row to *Every effect* above (`tests/readmeExamples.test.ts` fails until you do, and checks your example).

A new kind of condition is one entry in the `CONDITIONS` table in `src/quests/story/conditions.ts`, with the same last two steps (`condition_...` in the schema, a row in *Every condition*).

The checks live in `src/quests/story/`: `shapeCheck.ts` (field types, empty text, unknown fields), `contentChecker.ts` (tags, effects, conditions, blanks, locations; run by the loader, `loadStory.ts`; it keeps track of the place in the piece, like `chosen[0].then[1]`), `storyCheck.ts` (across the whole library: ids, twins, pictures, events no quest can meet, boss stat blocks, and the expedition check in `src/quests/expeditions/expeditionCheck.ts`) and `storyTemplates.ts` (the starters in `templates/`, each checked as if pasted in). `src/contentCheck/contentReport.ts` runs them all over the real files for `npm run check-content` and `npm test`. A new kind of mistake goes in one of them, with a test and a message naming the file, the piece and the place in it, and what's allowed there (`hintFor` in `src/contentCheck/wordHints.ts`).

## Where the content came from

`events.json` and `pieces.json` come from n's Godot game Quest (cymoto/quest, `data/story/`); its `EVENT_FORMAT.md` describes the same format. What changed, because this game has no classes:

- A class check like `"requires": "cleric"` became a stat check: `{ "stat": "FAI", "atLeast": 5 }`. Cleric is Faith, paladin is Toughness (`DEF`), elf is Agility and pirate is Strength.
- A class target like `"to": "cleric"` became `"to": "best_FAI"`, and text that named a class ("The Cleric kneels") became `{best_FAI} kneels`.
- In single player you choose for the whole party, so `voters` and `{voters}` mean the whole party, every vote condition counts everyone as voting for the choice, and `outvoted` never runs. It stays in the files for multiplayer.
- The quest names moved to `src/quests/kinds/data/bossQuests.json`.
- Added here: the follow-up events, the `helped_travellers` tag, ten road and expedition events (`wild_honey`, `swollen_ford`, `mapmaker`, `roadside_dice`, `fever_camp`, `bone_fishers`, `procession`, `shipwreck`, `web_hollow`, `lightning_ridge`, each with a picture of its own), and the events for the new bosses (which reuse older pictures for now: the heralds use the skeleton herald's picture, for example).
