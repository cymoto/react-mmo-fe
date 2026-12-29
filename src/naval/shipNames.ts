/** Names for the ships, in order: the player's, then the enemy's (the playground's and the port's when none is given). */
export const PLAYER_SHIP_NAMES = ['Seahawk', 'Tern', 'Resolute', 'Kestrel']
export const ENEMY_SHIP_NAMES = ['Black Gull', 'Corsair', 'Red Maw', 'Wraith']
/** Names for a pirate fleet's ships (a fleet has at most PIRATE_FLEET_MAX_SHIPS, see config/port.ts). */
export const PIRATE_SHIP_NAMES = ['Black Gull', 'Corsair', 'Red Maw', 'Wraith', 'Sea Viper', 'Grim Tide']

/** The name of a side's nth ship (counting from 0), with a number added if the list runs out. */
export const shipName = (names: readonly string[], index: number): string => {
  return names[index] ?? `Ship ${index + 1}`
}
