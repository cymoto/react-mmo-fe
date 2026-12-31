/**
 * Battle playground config: the limits of the practice battle's setup form
 * (Info tab, see src/ui/info/playground/). Nothing set up there is ever saved.
 * Change a number here and the form picks it up.
 */

/** The most troops of one kind the form allows (more than fit on the map just wait in reserve). */
export const MAX_PLAYGROUND_TROOPS = 12
/** The highest challenge rating the form offers for the enemies. */
export const MAX_PLAYGROUND_CR = 10
/** The highest stat level a made-up hero can have (every stat is set to it). A guess: 10 is plenty for every item's needs. */
export const MAX_HERO_STAT = 10
