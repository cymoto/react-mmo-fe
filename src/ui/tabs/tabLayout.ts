/**
 * How the tab buttons along the top are laid out: most stand alone, and
 * the five that look after your adventurers (Barracks, Armory, Bazaar, Magic Academy,
 * Temple) sit together in a labeled "Unit management" group. Info and
 * Settings aren't in the row: they sit on their own in the page's top right corner,
 * with the Admin tab after them for the admin only (see cornerTabsFor).
 * Each tab, and the group, has a pixel-art icon drawn by scripts/draw-tab-icons.mjs.
 */

/** A labeled group of tabs. */
export interface TabGroup {
  group: string
  screens: readonly ScreenName[]
}

/**
 * Every screen the tab bar can switch to. Battles happen inside Quests, at a quest's last stop.
 * Expeditions is only the board of trips: a trip under way plays on the Quests screen, like a quest.
 */
export type ScreenName = 'Home' | 'Map' | 'Inn' | 'Barracks' | 'Armory' | 'Bazaar' | 'Magic Academy' | 'Temple' | 'Quests' | 'Expeditions' | 'Mail' | 'Info' | 'Settings' | 'Admin'

/** The main tab row from left to right: a screen name is one tab, a group is several under one label. */
export const TAB_LAYOUT: readonly (ScreenName | TabGroup)[] = [
  'Home',
  'Map',
  'Inn',
  'Quests',
  'Expeditions',
  'Mail',
  { group: 'Unit management', screens: ['Barracks', 'Armory', 'Bazaar', 'Magic Academy', 'Temple'] },
]

/** The tabs in the page's top right corner, away from the main row. */
export const CORNER_TABS: readonly ScreenName[] = ['Info', 'Settings']

/** The tab only the admin sees, after the corner tabs (the Worker checks again on every admin request). */
export const ADMIN_TAB: ScreenName = 'Admin'

/** The corner tabs this player sees: Info and Settings, and Admin for the admin. */
export const cornerTabsFor = (isAdmin: boolean): readonly ScreenName[] => {
  return isAdmin ? [...CORNER_TABS, ADMIN_TAB] : CORNER_TABS
}

/** Every screen: the main row in order (groups opened up), then the corner tabs, then Admin. */
export const SCREENS: readonly ScreenName[] = [...TAB_LAYOUT.flatMap((item) => (typeof item === 'string' ? [item] : item.screens)), ...cornerTabsFor(true)]

/** The icon for a tab or a group, like "/art/tabs/magic-academy.svg" for "Magic Academy". */
export const tabIconUrl = (name: string): string => {
  return `/art/tabs/${artId(name)}.svg`
}

/** A tab's name as a file name: lower case with dashes, like "magic-academy" for "Magic Academy". */
export const artId = (name: string): string => {
  return name.toLowerCase().replace(/ /g, '-')
}
