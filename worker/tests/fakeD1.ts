// A stand-in for Cloudflare's D1 database in the worker tests.
//
// D1 is SQLite, and Node has SQLite built in (node:sqlite), so the tests run the Worker's real SQL
// against a real database kept in memory. The tables come from the same migration files
// Cloudflare runs (migrations/), so a test fails if the code and the tables don't match.
// Only the D1 calls the Worker uses are here (see worker/env.ts).

import { DatabaseSync } from 'node:sqlite'
import type { D1Database, D1PreparedStatement, D1Result, Env } from '../env'
import cloudSaves from '../../migrations/0001_cloud_saves.sql?raw'
import admin from '../../migrations/0002_admin.sql?raw'

/** One statement with its values bound, run when the Worker calls first(), all() or run(). */
class FakeStatement implements D1PreparedStatement {
  private readonly database: DatabaseSync
  private readonly sql: string
  private readonly values: unknown[]

  constructor(database: DatabaseSync, sql: string, values: unknown[] = []) {
    this.database = database
    this.sql = sql
    this.values = values
  }

  bind(...values: unknown[]): D1PreparedStatement {
    return new FakeStatement(this.database, this.sql, values)
  }

  async first<T>(): Promise<T | null> {
    return (this.database.prepare(this.sql).get(...this.values) as T | undefined) ?? null
  }

  async all<T>(): Promise<{ results: T[] }> {
    return { results: this.database.prepare(this.sql).all(...this.values) as T[] }
  }

  async run(): Promise<D1Result> {
    return this.runNow()
  }

  /** Runs it straight away (batch() needs this without waiting). */
  runNow(): D1Result {
    const { changes } = this.database.prepare(this.sql).run(...this.values)
    return { meta: { changes: Number(changes) } }
  }
}

/** A fresh in-memory database with every table from migrations/. */
export const fakeD1 = (): D1Database & { raw: DatabaseSync } => {
  const database = new DatabaseSync(':memory:')
  database.exec(cloudSaves)
  database.exec(admin)
  return {
    raw: database,
    prepare: (sql) => new FakeStatement(database, sql),
    // D1 runs a batch as one transaction: all of it happens, or none of it.
    async batch(statements) {
      database.exec('BEGIN')
      try {
        const results = statements.map((statement) => (statement as FakeStatement).runNow())
        database.exec('COMMIT')
        return results
      } catch (error) {
        database.exec('ROLLBACK')
        throw error
      }
    },
  }
}

/** SHA-256 of "owner@example.com": the stand-in for the real admin email's hash in wrangler.jsonc. */
export const OWNER_EMAIL = 'owner@example.com'
export const OWNER_HASH = 'c8cd3c6427301eaf6665bccacd65ddb614527acc843a15463e3faba57124c351'

/** The Worker's bindings for a test: a fresh database, the test admin, and no Google secrets or built game. */
export const testEnv = (): Env & { DB: ReturnType<typeof fakeD1> } => {
  return {
    DB: fakeD1(),
    ALLOWED_EMAIL_SHA256: OWNER_HASH,
    ASSETS: { fetch: async () => new Response('the game') },
  }
}
