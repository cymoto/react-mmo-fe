// What the Worker gets from Cloudflare: the database and the two Google secrets.
//
// D1 is Cloudflare's database (SQLite). Only the few calls this Worker uses are typed here,
// so the project needs no extra type package.

export interface D1Result {
  meta: { changes: number }
}

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement
  first<T = Record<string, unknown>>(): Promise<T | null>
  /** Every row the statement finds. */
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>
  run(): Promise<D1Result>
}

export interface D1Database {
  prepare(sql: string): D1PreparedStatement
  batch(statements: D1PreparedStatement[]): Promise<D1Result[]>
}

export interface Env {
  /** The react-mmo-fe database (tables in migrations/). */
  DB: D1Database
  /** Set as Worker secrets in Cloudflare (see the README). Until they're set, sign-in is switched off. */
  GOOGLE_CLIENT_ID?: string
  GOOGLE_CLIENT_SECRET?: string
  /** SHA-256 of the admin's email (a plain var in wrangler.jsonc; see worker/allowedEmail.ts). The admin may always sign in. */
  ALLOWED_EMAIL_SHA256?: string
  /** Serves the built game in ./dist. */
  ASSETS: { fetch(request: Request): Promise<Response> }
}
