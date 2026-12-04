import type { SqlDatabase } from "./sql";

/** Where syncing got to, kept in the person's own database (the `sync_state` table). */
export class SyncState {
  constructor(private readonly db: SqlDatabase) {}

  get(name: string): string | null {
    return (
      this.db.get<{ value: string }>(
        "SELECT value FROM sync_state WHERE name = ?",
        name,
      )?.value ?? null
    );
  }

  set(name: string, value: string): void {
    this.db.run(
      `INSERT INTO sync_state (name, value) VALUES (?, ?)
       ON CONFLICT (name) DO UPDATE SET value = excluded.value`,
      name,
      value,
    );
  }
}
