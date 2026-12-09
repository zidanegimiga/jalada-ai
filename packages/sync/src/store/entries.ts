import type { LocalEntry } from "../records";
import type { SqlDatabase } from "./sql";

/** An entry as the API sends it, with the fields the apps read. */
export type ServerEntry = {
  id: string;
  kind: string;
  status: string;
  occurred_on: string | null;
  direction: string | null;
  amount_cents: number | null;
  counterparty: string | null;
  category: string | null;
  category_name: string | null;
  purpose: string;
  mpesa_code: string | null;
  /** Missing from a server older than entry versions. */
  version?: number;
};

const FIELDS = [
  "id",
  "kind",
  "status",
  "occurred_on",
  "direction",
  "amount_cents",
  "counterparty",
  "category",
  "category_name",
  "purpose",
  "mpesa_code",
  "version",
] as const;

const COLUMNS = FIELDS.join(", ");

const SAVE = `INSERT INTO entries (${COLUMNS}, server_copy, pulled_at)
  VALUES (${[...FIELDS, "server_copy", "pulled_at"].map(() => "?").join(", ")})
  ON CONFLICT (id) DO UPDATE SET
    ${[...FIELDS.slice(1), "server_copy", "pulled_at"].map((f) => `${f} = excluded.${f}`).join(", ")}`;

/** The entries copied from the server, read and written in this device's database. */
export class EntryStore {
  constructor(private readonly db: SqlDatabase) {}

  /** Keeps the server's copies, replacing older ones, all or nothing. */
  saveFromServer(entries: ServerEntry[], pulledAt: string): void {
    this.db.transaction(() => this.save(entries, pulledAt));
  }

  /**
   * One page of the change feed: entries to keep, entries no longer in the ledger, and where
   * the feed got to, all saved together or not at all.
   */
  applyChanges(
    kept: ServerEntry[],
    gone: string[],
    pulledAt: string,
    position: { name: string; value: string },
  ): void {
    this.db.transaction(() => {
      this.save(kept, pulledAt);
      for (const id of gone)
        this.db.run("DELETE FROM entries WHERE id = ?", id);
      this.db.run(
        `INSERT INTO sync_state (name, value) VALUES (?, ?)
         ON CONFLICT (name) DO UPDATE SET value = excluded.value`,
        position.name,
        position.value,
      );
    });
  }

  /**
   * Newest first, a page at a time. `search` keeps entries whose counterparty, category or
   * M-Pesa code contains it, ignoring case.
   */
  list(limit = 50, offset = 0, search = ""): LocalEntry[] {
    const words = search.trim();
    if (!words) {
      return this.db
        .all<ServerEntry>(
          `SELECT ${COLUMNS} FROM entries
           ORDER BY occurred_on DESC, id LIMIT ? OFFSET ?`,
          limit,
          offset,
        )
        .map(toLocalEntry);
    }
    // % and _ in what the person typed are matched as themselves.
    const like = `%${words.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    return this.db
      .all<ServerEntry>(
        `SELECT ${COLUMNS} FROM entries
         WHERE counterparty LIKE ? ESCAPE '\\'
            OR category_name LIKE ? ESCAPE '\\'
            OR mpesa_code LIKE ? ESCAPE '\\'
         ORDER BY occurred_on DESC, id LIMIT ? OFFSET ?`,
        like,
        like,
        like,
        limit,
        offset,
      )
      .map(toLocalEntry);
  }

  /** One entry as the server last sent it, or null. */
  get(id: string): ServerEntry | null {
    return this.db.get<ServerEntry>(
      `SELECT ${COLUMNS} FROM entries WHERE id = ?`,
      id,
    );
  }

  count(): number {
    return (
      this.db.get<{ n: number }>("SELECT count(*) AS n FROM entries")?.n ?? 0
    );
  }

  /** Only ever called inside a transaction. */
  private save(entries: ServerEntry[], pulledAt: string): void {
    for (const entry of entries) {
      const row = { ...entry, version: entry.version ?? 0 };
      this.db.run(
        SAVE,
        ...FIELDS.map((field) => row[field] ?? null),
        JSON.stringify(entry),
        pulledAt,
      );
    }
  }
}

function toLocalEntry(r: ServerEntry): LocalEntry {
  return {
    id: r.id,
    status: r.status,
    occurredOn: r.occurred_on,
    direction:
      r.direction === "in" || r.direction === "out" ? r.direction : null,
    amountCents: r.amount_cents,
    counterparty: r.counterparty,
    category: r.category,
    categoryName: r.category_name,
    purpose: r.purpose,
    pending: false,
  };
}
