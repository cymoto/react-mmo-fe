// The HTTP helpers the Worker files share: cookies, random tokens, hashing and answers (JSON, redirects).

/** The value of one cookie the browser sent, or null. The Cookie header looks like "a=1; b=2". */
export const readCookie = (request: Request, name: string): string | null => {
  for (const part of (request.headers.get('Cookie') ?? '').split(';')) {
    // Split on the first "=" only: a value may hold "=" too, so the rest is joined back up.
    const [key, ...value] = part.trim().split('=')
    if (key === name) return value.join('=')
  }
  return null
}

/** A long random hex string, for session cookies and sign-in states. */
export const randomToken = (): string => {
  return toHex(crypto.getRandomValues(new Uint8Array(32)))
}

/** SHA-256 of some text, as hex. Only hashes of tokens go in the database, so a leaked table can't sign anyone in. */
export const sha256 = async (text: string): Promise<string> => {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return toHex(new Uint8Array(digest))
}

/** Bytes as hex text, two characters per byte: [1, 255] -> "01ff". */
export const toHex = (bytes: Uint8Array): string => {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

/** A JSON answer that browsers and caches never keep. */
export const json = (body: unknown, status = 200): Response => {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })
}

/** Sends the browser somewhere else, setting these cookies on the way. */
export const redirect = (location: string, cookies: string[]): Response => {
  const headers = new Headers({ Location: location, 'Cache-Control': 'no-store' })
  for (const cookie of cookies) headers.append('Set-Cookie', cookie)
  return new Response(null, { status: 302, headers })
}

/**
 * A Set-Cookie header value for a cookie only the Worker reads. HttpOnly: page scripts can't read it.
 * Secure: only sent over HTTPS. SameSite=Lax: it still comes back when Google sends the browser home.
 * A Max-Age of 0 deletes the cookie.
 */
export const workerCookie = (name: string, value: string, path: string, maxAgeSeconds: number): string => {
  return `${name}=${value}; Path=${path}; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAgeSeconds}`
}

/** The request's body read as a JSON object, or an empty object when it's missing, broken or not an object. */
export const readJsonObject = async (request: Request): Promise<Record<string, unknown>> => {
  try {
    const body: unknown = await request.json()
    return typeof body === 'object' && body !== null && !Array.isArray(body) ? (body as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}
