/**
 * Your own character: the hero you make when a new game starts (see heroes/playerCharacter.ts).
 * They go on every quest, on top of the party you pick. Change a number here and the
 * character maker and its rules pick it up. Your kingdom's name limit is here too.
 */

/** Every one of the six stats starts at this (n: "each stat should start at 2"). */
export const PLAYER_STAT_START = 2
/** Points to spend on top of that, any way you like: no lowest or highest per stat (n: "give them 8 points to spend"). */
export const PLAYER_STAT_POINTS = 8
/** The longest name the character maker takes, in letters (a guess: long enough for most names, short enough for the cards). */
export const PLAYER_NAME_MAX_LENGTH = 20
/** The longest name your kingdom can have, in letters (asked for on the world map, and in the new game book preview). */
export const KINGDOM_NAME_MAX = 30
