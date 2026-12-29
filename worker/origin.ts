// Which pages may ask the Worker to change things.
//
// A browser sends an Origin header saying which site a request came from. Checking it stops another
// site from making a signed-in player's browser save or sign out behind their back (the cookie would
// go along by itself).

/** The game's own site: the only origin allowed to change things. */
export const SITE = 'https://idle.cycat.dev'

/** GET requests may come from anywhere (they change nothing); anything else must come from the game's own page. */
export const isAllowedOrigin = (method: string, origin: string | null): boolean => {
  return method === 'GET' || origin === SITE
}
