/**
 * How the tab buttons along the top are laid out: most stand alone, and
 * the four that look after your adventurers (Barracks, Armory, Magic Academy,
 * Temple) sit together in a labeled "Unit management" group.
 * Each tab, and the group, has a pixel-art icon drawn by scripts/draw-tab-icons.mjs.
 */

/** A labeled group of tabs. */
export interface TabGroup {
  group: string
  screens: readonly ScreenName[]
}

/** Every screen the tab bar can switch to. Battles happen inside Quests, at a quest's last stop. */
export type ScreenName = 'Home' | 'Map' | 'Inn' | 'Barracks' | 'Armory' | 'Magic Academy' | 'Temple' | 'Quests' | 'Mail' | 'Info' | 'Settings'

/** The tab bar from left to right: a screen name is one tab, a group is several under one label. */
export const TAB_LAYOUT: readonly (ScreenName | TabGroup)[] = [
  'Home',
  'Map',
  'Inn',
  { group: 'Unit management', screens: ['Barracks', 'Armory', 'Magic Academy', 'Temple'] },
  'Quests',
  'Mail',
  'Info',
  'Settings',
]

/** Every screen in tab order, with the groups opened up. */
export const SCREENS: readonly ScreenName[] = TAB_LAYOUT.flatMap((item) => (typeof item === 'string' ? [item] : item.screens))

/** The icon for a tab or a group, like "/art/tabs/magic-academy.svg" for "Magic Academy". */
export function tabIconUrl(name: string): string {
  return `/art/tabs/${name.toLowerCase().replace(/ /g, '-')}.svg`
}
