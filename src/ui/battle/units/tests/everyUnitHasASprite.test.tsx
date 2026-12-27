/**
 * EVERY unit in EVERY battle has a sprite (n asked for this after the quest units vanished).
 *
 * This builds real battles with the game's own setups (quest battles for every villain, both
 * garrison fights with every troop kind, the Info tab's playground with every enemy and boss,
 * the Lich after it raises thralls) and real units of every kind (every enemy, boss, troop, and
 * adventurers in every armor and weapon). Then it draws each unit the way the board does and runs
 * the checks in spriteChecks.tsx: it's drawn from sprite sheets, every file it uses is in public/,
 * its sheets are in layout.json with the rows it plays, and its box leaves the sprite its tile.
 *
 * Everything is read from the config lists, so a new enemy, boss, troop, gear item or villain is
 * checked here with no change to this file. A new kind of battle needs one more entry in BATTLES.
 *
 * Each test collects every problem before failing, so the message lists all of them at once.
 */
import { describe, expect, it } from 'vitest'
import { BOSSES, ENEMIES } from '../../../../config/enemies'
import { MAX_PARTY } from '../../../../config/quests'
import { MAP_COLS, MAP_ROWS } from '../../../../config/terrain'
import { noTroops, TROOP_KINDS, type TroopCounts } from '../../../../config/troops'
import { SeededDice } from '../../../../core/random'
import type { Battle } from '../../../../battle/battleState'
import { bossUnit, enemyUnit } from '../../../../battle/enemies/enemyUnits'
import { createAmbushBattle, createDefenseBattle } from '../../../../battle/garrison/fightSetups'
import { troopId, troopUnit } from '../../../../battle/garrison/troops'
import { unitFromAdventurer } from '../../../../battle/party/adventurerUnit'
import { createPlaygroundBattle, type PlaygroundMap } from '../../../../battle/setup/playground'
import { createBattle } from '../../../../battle/setup/setup'
import { BOSS_TILE } from '../../../../battle/setup/startingTiles'
import { runEnemyPhase } from '../../../../battle/turns/enemyPhase'
import { GEAR_IDS, GEAR_TIER_IDS, gearInfo, itemsInTier, type GearId } from '../../../../gear/gear'
import type { Adventurer } from '../../../../heroes/adventurers'
import { makeTestAdventurer } from '../../../../heroes/tests/testAdventurer'
import { FACINGS } from '../../../../naval/facing'
import { createNavalBattle } from '../../../../naval/setup'
import { createBoardingBattle } from '../../../../battle/boarding/boardingSetup'
import { heroCaptainUnit, playgroundCaptainUnit } from '../../../../battle/boarding/deckCrew'
import { SHIP_KIND_IDS } from '../../../../config/port'
import { MAX_SHIPS_PER_SIDE, MAX_CREW, MAX_RIFLEMEN } from '../../../../config/naval'
import { emptyNextFight } from '../../../../quests/story/context'
import { STORY } from '../../../../quests/story/library'
import { NAVAL_ART, shipArt, shipPicture } from '../../../naval/board/navalArt'
import { battleSpriteProblems, boardGear, isPublicFile, spriteLayers, unitSpriteProblems } from './spriteChecks'
import { HAIR_COLOR_IDS, HERO_GENDERS, SKIN_TONE_IDS, hairStylesFor } from '../../../../config/heroLooks'
import { DEFAULT_HERO_LOOK, type HeroLook } from '../../../../heroes/heroLook'
import { allHairSheetIds, allHeroBodySheetIds, hairSheetId, heroBodySheetId } from '../../../../sprites/heroLookSheets'

// ---------------------------------------------------------------------------
// What to build: every kind, straight from the config lists
// ---------------------------------------------------------------------------

const ENEMY_KINDS = Object.keys(ENEMIES)
const VILLAINS = Object.keys(BOSSES)
const WEAPON_IDS = GEAR_IDS.filter((id) => gearInfo(id).slot === 'weapon')
const ARMOR_IDS = GEAR_IDS.filter((id) => gearInfo(id).slot === 'armor')

/** Party sizes that change a quest's lineup (one more minion than heroes): the smallest and the biggest. */
const PARTY_SIZES = [1, MAX_PARTY]
/** Challenge ratings to try: the normal one and a hard one (stats change; the drawing mustn't). */
const CHALLENGE_RATINGS = [1, 5]
/** How many enemies the playground gets at once, so they all fit on every map. */
const PLAYGROUND_GROUP_SIZE = 5

/** Stats high enough to wear and hold anything in the armory. */
const STRONG = { strength: 20, intelligence: 20, agility: 20, wisdom: 20, faith: 20, toughness: 20 }

/**
 * Every look a hero can have: each gender's hair styles, going round the skin tones and hair colors
 * so every body sheet and every style and color shows up (each look is a whole, valid one).
 */
const LOOKS: HeroLook[] = HERO_GENDERS.flatMap((gender) =>
  hairStylesFor(gender).flatMap((hair, styleIndex) =>
    HAIR_COLOR_IDS.map((hairColor, colorIndex) => ({ gender, hair, hairColor, skin: SKIN_TONE_IDS[(styleIndex + colorIndex) % SKIN_TONE_IDS.length] })),
  ),
)

/** An adventurer wearing this armor and holding this weapon (either can be null), with a look (the default unless given). */
function adventurerWith(id: string, armor: GearId | null, weapon: GearId | null, look: HeroLook = DEFAULT_HERO_LOOK): Adventurer {
  return makeTestAdventurer({ id, name: id, stats: STRONG, gear: { armor, weapon }, look })
}

/** A party of `size` adventurers, going round the armor, weapons and looks so each party is dressed differently. */
function partyOf(size: number): Adventurer[] {
  return Array.from({ length: size }, (_, index) =>
    adventurerWith(`a${index + 1}`, ARMOR_IDS[index % ARMOR_IDS.length], WEAPON_IDS[index % WEAPON_IDS.length], LOOKS[index % LOOKS.length]),
  )
}

/** The list cut into groups of `size` (the last one can be smaller). */
function groupsOf<T>(list: readonly T[], size: number): T[][] {
  return Array.from({ length: Math.ceil(list.length / size) }, (_, index) => list.slice(index * size, (index + 1) * size))
}

/** This many of every troop kind. */
function everyTroop(count: number): TroopCounts {
  return Object.fromEntries(TROOP_KINDS.map((kind) => [kind, count])) as TroopCounts
}

/** Only this many of one troop kind. */
function onlyTroop(kind: keyof TroopCounts, count: number): TroopCounts {
  return { ...noTroops(), [kind]: count }
}

// ---------------------------------------------------------------------------
// The battles
// ---------------------------------------------------------------------------

/** One battle to check, with the adventurers on its side (the board looks their armor up on them). */
interface BattleCase {
  name: string
  battle: Battle
  adventurers: Adventurer[]
}

/** A quest's battle against this villain, set up the way a quest sets it up (setup.ts), with their real minions (pieces.json tags). */
function questBattle(villain: string, partySize: number, challengeRating: number): BattleCase {
  const party = partyOf(partySize)
  const hp = Object.fromEntries(party.map((adventurer) => [adventurer.id, 30]))
  const battle = createBattle({
    party,
    hp,
    statBonus: {},
    villain,
    villainTags: STORY.villainTags,
    nextFight: emptyNextFight(),
    dice: new SeededDice(7),
    challengeRating,
  })
  return { name: `quest vs ${villain}, party ${partySize}, CR ${challengeRating}`, battle, adventurers: party }
}

/** Every villain's quest battle, at each party size and challenge rating. */
function questBattles(): BattleCase[] {
  return VILLAINS.flatMap((villain) => PARTY_SIZES.flatMap((size) => CHALLENGE_RATINGS.map((cr) => questBattle(villain, size, cr))))
}

/**
 * Quest battles against every villain who raises the dead (the Lich), after one enemy turn, so the
 * thralls it summons are on the board too. Found by ability, so a new summoner is checked as well.
 */
function summonerBattles(): BattleCase[] {
  return SUMMONERS.map((villain) => {
    const start = questBattle(villain, 2, 1)
    return { ...start, name: `${start.name}, after it summons`, battle: afterOneEnemyTurn(start.battle) }
  })
}

/** The villains whose boss raises minions during the fight (the Lich of Ehramast). */
const SUMMONERS = VILLAINS.filter((villain) => BOSSES[villain].ability?.kind === 'summon')

/** The battle after the enemies take one turn (the party just waits). */
function afterOneEnemyTurn(battle: Battle): Battle {
  return runEnemyPhase(battle, new SeededDice(11))
}

/** The two garrison fights (an ambushed convoy, a village gate), by name. */
const GARRISON_FIGHTS = { 'convoy ambush': createAmbushBattle, 'village gate defense': createDefenseBattle }

/** Every garrison fight with every troop kind together, then each kind alone, against bandits (their outfits), at two strengths. */
function garrisonBattles(): BattleCase[] {
  const troopMixes: [string, TroopCounts][] = [['every troop', everyTroop(2)], ...TROOP_KINDS.map((kind): [string, TroopCounts] => [`${kind}s`, onlyTroop(kind, 3)])]
  return Object.entries(GARRISON_FIGHTS).flatMap(([fightName, create]) =>
    troopMixes.flatMap(([mixName, troops]) =>
      [1, 3].map((strength) => ({
        name: `${fightName}, ${mixName}, strength ${strength}`,
        battle: create({ troops, garrisonLevel: 1, strength, dice: new SeededDice(3) }),
        adventurers: [],
      })),
    ),
  )
}

/**
 * Boarding battles (a fight on a ship's deck): on every kind of ship's deck, the player's side with
 * a hero captain, riflemen and sailors, and the pirates with their captain, riflemen and deckhands.
 * Also one with the naval playground's stand-in captain.
 */
function boardingBattles(): BattleCase[] {
  const [hero] = partyOf(1)
  const crews = { riflemen: 2, crew: 2 }
  const onEveryDeck = SHIP_KIND_IDS.map((deck) => ({
    name: `boarding battle on a ${deck}'s deck`,
    battle: createBoardingBattle({ deck, playerBoards: false, player: { ...crews, captain: heroCaptainUnit(hero) }, pirates: crews }),
    adventurers: [hero],
  }))
  const playground = createBoardingBattle({ deck: 'escort', playerBoards: true, player: { ...crews, captain: playgroundCaptainUnit('captain-p1') }, pirates: crews })
  return [...onEveryDeck, { name: 'boarding battle with the playground captain', battle: playground, adventurers: [] }]
}

/** The playground's maps. */
const PLAYGROUND_MAPS: PlaygroundMap[] = ['ambush', 'defense', 'quest']

/** A playground battle on this map with these enemies (and this boss), with heroes and one of every troop on your side. */
function playgroundBattle(map: PlaygroundMap, enemies: string[], boss: string | null): BattleCase {
  const heroes = partyOf(2)
  const setup = { map, troops: everyTroop(1), enemies, garrisonLevel: 1, challengeRating: 1, heroes, boss }
  const name = `playground ${map}, ${boss ?? enemies.join(', ')}`
  return { name, battle: createPlaygroundBattle(setup, 5).battle, adventurers: heroes }
}

/** Every enemy kind on every playground map (a few at a time, so they fit), and every boss on the quest map. */
function playgroundBattles(): BattleCase[] {
  const enemyGroups = groupsOf(ENEMY_KINDS, PLAYGROUND_GROUP_SIZE)
  const withEnemies = PLAYGROUND_MAPS.flatMap((map) => enemyGroups.map((group) => playgroundBattle(map, group, null)))
  const withBosses = VILLAINS.map((villain) => playgroundBattle('quest', ['skeleton'], villain))
  return [...withEnemies, ...withBosses]
}

const BATTLES: BattleCase[] = [...questBattles(), ...summonerBattles(), ...garrisonBattles(), ...boardingBattles(), ...playgroundBattles()]

describe('every unit in every battle draws a sprite', () => {
  it.each(BATTLES.map((each) => [each.name, each] as const))('%s', (_name, { battle, adventurers }) => {
    expect(battle.units.length).toBeGreaterThan(0)
    expect(battleSpriteProblems(battle, adventurers)).toEqual([])
  })

  it.each(SUMMONERS)('%s really has summoned minions after its turn (so they get checked)', (villain) => {
    const before = questBattle(villain, 2, 1).battle
    expect(afterOneEnemyTurn(before).units.length).toBeGreaterThan(before.units.length)
  })

  it('every enemy kind and every boss stood in at least one of the battles above', () => {
    const kindsSeen = new Set(BATTLES.flatMap(({ battle }) => battle.units.map((unit) => unit.kind)))
    const bossNamesSeen = new Set(BATTLES.flatMap(({ battle }) => battle.units.filter((unit) => unit.id === 'boss').map((unit) => unit.name.toLowerCase())))
    expect(ENEMY_KINDS.filter((kind) => !kindsSeen.has(kind))).toEqual([])
    expect(VILLAINS.filter((villain) => !bossNamesSeen.has(villain.toLowerCase()))).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// Every unit kind on its own, on the biggest (quest) board
// ---------------------------------------------------------------------------

const QUEST_BOARD = { cols: MAP_COLS, rows: MAP_ROWS }
const TILE = { x: 3, y: 3 }

describe('every unit kind draws a sprite', () => {
  it.each(ENEMY_KINDS)('enemy %s', (kind) => {
    const unit = enemyUnit(kind, 'e1', TILE)
    expect(unitSpriteProblems(unit, boardGear(unit, []), QUEST_BOARD)).toEqual([])
  })

  it.each(VILLAINS)('boss %s', (villain) => {
    const unit = bossUnit(villain, 4, 0, BOSS_TILE)
    expect(unitSpriteProblems(unit, boardGear(unit, []), QUEST_BOARD)).toEqual([])
  })

  it.each(TROOP_KINDS)('troop %s', (kind) => {
    const unit = troopUnit(kind, 1, troopId(kind, 1), TILE)
    expect(unitSpriteProblems(unit, boardGear(unit, []), QUEST_BOARD)).toEqual([])
  })

  // Every armor with every weapon, and each with nothing (an adventurer can wear or hold nothing).
  it('an adventurer in every armor holding every weapon (and with neither)', () => {
    const problems = [null, ...ARMOR_IDS].flatMap((armor) =>
      [null, ...WEAPON_IDS].flatMap((weapon) => {
        const adventurer = adventurerWith(`${armor ?? 'no-armor'}+${weapon ?? 'no-weapon'}`, armor, weapon)
        const unit = unitFromAdventurer(adventurer, 30, {}, TILE)
        return unitSpriteProblems(unit, boardGear(unit, [adventurer]), QUEST_BOARD)
      }),
    )
    expect(problems).toEqual([])
  })

  // Tiered gear (Bronze up to Red diamond) is drawn from that tier's own sheet (weapons/tiers/, hero-armor/tiers/), so every tier must have one.
  it.each(GEAR_TIER_IDS)('%s tier: an adventurer in every armor holding every weapon', (tier) => {
    const armors = itemsInTier(ARMOR_IDS, tier)
    const weapons = itemsInTier(WEAPON_IDS, tier)
    const problems = armors.flatMap((armor) =>
      weapons.map((weapon) => {
        const adventurer = adventurerWith(`${armor}+${weapon}`, armor, weapon)
        const unit = unitFromAdventurer(adventurer, 30, {}, TILE)
        return unitSpriteProblems(unit, boardGear(unit, [adventurer]), QUEST_BOARD)
      }),
    )
    expect(problems.flat()).toEqual([])
  })

  it('a hero in every look (every body, hair style and color), in every armor', () => {
    const problems = LOOKS.flatMap((look, index) =>
      [null, ...ARMOR_IDS].flatMap((armor) => {
        const adventurer = adventurerWith(`look-${index}+${armor ?? 'no-armor'}`, armor, 'short-sword', look)
        const unit = unitFromAdventurer(adventurer, 30, {}, TILE)
        return unitSpriteProblems(unit, boardGear(unit, [adventurer]), QUEST_BOARD)
      }),
    )
    expect(problems).toEqual([])
  })

  it('a hero from a battle saved before looks (no look on the unit) is drawn in the default look', () => {
    const adventurer = adventurerWith('old-save', 'plate-armor', 'short-sword')
    const { look: _look, ...unit } = unitFromAdventurer(adventurer, 30, {}, TILE)
    expect(unitSpriteProblems(unit, boardGear(unit, [adventurer]), QUEST_BOARD)).toEqual([])
    expect(spriteLayers(unit, boardGear(unit, [adventurer]))).toContainEqual({ kind: 'heroArmor', id: 'plate-armor' })
  })

  it('every hero look in the test above uses every body and every hair sheet', () => {
    const bodies = new Set(LOOKS.map((look) => heroBodySheetId(look.gender, look.skin)))
    const hair = new Set(LOOKS.map((look) => hairSheetId(look.hair, look.hairColor)))
    expect(allHeroBodySheetIds().filter((id) => !bodies.has(id))).toEqual([])
    expect(allHairSheetIds().filter((id) => !hair.has(id))).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// Sea battles: ships are one picture per facing
// ---------------------------------------------------------------------------

describe('every ship in a sea battle has a picture', () => {
  it.each(FACINGS)('a ship facing %s', (facing) => {
    expect(isPublicFile(shipArt(facing))).toBe(true)
  })

  it('every ship on the biggest playground sea resolves to a picture file', () => {
    const fleet = Array.from({ length: MAX_SHIPS_PER_SIDE }, () => ({ riflemen: MAX_RIFLEMEN, crew: MAX_CREW }))
    const battle = createNavalBattle({ player: fleet, enemy: fleet }, 1)
    expect(battle.ships.length).toBe(MAX_SHIPS_PER_SIDE * 2)
    expect(battle.ships.map(shipPicture).filter((file) => !isPublicFile(file))).toEqual([])
  })

  it('the rest of the sea battle pictures (deck, sailors, shots) are files', () => {
    expect(Object.values(NAVAL_ART).filter((file) => !isPublicFile(file))).toEqual([])
  })
})
