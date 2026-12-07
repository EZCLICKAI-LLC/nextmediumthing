import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import * as schema from './schema.ts'

export const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)))
/** Everything private lives here: the database and the saved browser logins. Never committed. */
export const DATA_DIR = process.env.HUB_DATA_DIR ? path.resolve(process.env.HUB_DATA_DIR) : path.join(ROOT, 'data')

mkdirSync(DATA_DIR, { recursive: true })

const sqlite = new Database(path.join(DATA_DIR, 'hub.db'))
sqlite.pragma('journal_mode = WAL')
sqlite.pragma('foreign_keys = ON')

export const db = drizzle(sqlite, { schema })

migrate(db, { migrationsFolder: path.join(ROOT, 'drizzle') })

export { schema }
