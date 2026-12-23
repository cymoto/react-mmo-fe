/** Names for the playground's ships, in order: the player's, then the enemy's. */
export const PLAYER_SHIP_NAMES = ['Seahawk', 'Tern', 'Resolute', 'Kestrel']
export const ENEMY_SHIP_NAMES = ['Black Gull', 'Corsair', 'Red Maw', 'Wraith']

/** The name of a side's nth ship (counting from 0), with a number added if the list runs out. */
export function shipName(names: readonly string[], index: number): string {
  return names[index] ?? `Ship ${index + 1}`
}
