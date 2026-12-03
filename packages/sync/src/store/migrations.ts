import type { SqlDatabase } from "./sql";

/**
 * The local database's tables, one step per version. A step is never edited once shipped;
 * a change is a new step. The version lives in SQLite's own `user_version`.
 */
const STEPS: string[] = [
  // 1: entries copied from the server, and where sync got to.
  `CREATE TABLE entries (
     id TEXT PRIMARY KEY,
     kind TEXT NOT NULL,
     status TEXT NOT NULL,
     occurred_on TEXT,
     direction TEXT,
     amount_cents INTEGER,
     counterparty TEXT,
     category TEXT,
     category_name TEXT,
     purpose TEXT NOT NULL,
     mpesa_code TEXT,
     server_copy TEXT NOT NULL,
     pulled_at TEXT NOT NULL
   );
   CREATE INDEX entries_newest_first ON entries (occurred_on DESC, id);
   CREATE TABLE sync_state (name TEXT PRIMARY KEY, value TEXT NOT NULL);`,
  // 2: changes made on this device, waiting to be sent in the order they were made.
  `CREATE TABLE changes (
     seq INTEGER PRIMARY KEY AUTOINCREMENT,
     id TEXT NOT NULL UNIQUE,
     kind TEXT NOT NULL,
     payload TEXT NOT NULL,
     summary TEXT NOT NULL,
     state TEXT NOT NULL,
     attempts INTEGER NOT NULL DEFAULT 0,
     problem TEXT,
     created_at TEXT NOT NULL,
     settled_at TEXT
   );
   CREATE INDEX changes_waiting ON changes (state, seq);`,
  // 3: the server's version of each entry, sent back with edits made here.
  `ALTER TABLE entries ADD COLUMN version INTEGER NOT NULL DEFAULT 0;`,
  // 4: the server's copy when a change was made from an older one, for the person to compare.
  `ALTER TABLE changes ADD COLUMN conflict TEXT;`,
];

export const LATEST = STEPS.length;

/** Brings the database up to the latest version, each step in its own transaction. */
export function migrate(db: SqlDatabase): number {
  const current =
    db.get<{ user_version: number }>("PRAGMA user_version")?.user_version ?? 0;
  for (let version = current; version < STEPS.length; version += 1) {
    db.transaction(() => {
      db.exec(STEPS[version] ?? "");
      db.exec(`PRAGMA user_version = ${version + 1}`);
    });
  }
  return LATEST;
}
