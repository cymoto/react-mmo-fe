// Types for the two things the worker tests use that the worker's own TypeScript setup doesn't know:
// Node's built-in SQLite (node:sqlite), and Vite's "?raw" imports, which load a file as plain text.
// (The worker's tsconfig leaves Node's types out on purpose, since the Worker runs on Cloudflare, not Node.)

declare module 'node:sqlite' {
  /** One SQL statement, ready to run with values for its ? marks. */
  export interface StatementSync {
    all(...values: unknown[]): Record<string, unknown>[]
    get(...values: unknown[]): Record<string, unknown> | undefined
    run(...values: unknown[]): { changes: number | bigint }
  }
  /** A SQLite database. ':memory:' makes one that only lives while the test runs. */
  export class DatabaseSync {
    constructor(path: string)
    exec(sql: string): void
    prepare(sql: string): StatementSync
  }
}

declare module '*.sql?raw' {
  const text: string
  export default text
}
