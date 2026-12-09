import type { SqlDatabase, SqlValue } from "@jalada/sync";
import { DatabaseSync } from "node:sqlite";

import type { EncryptedDatabases } from "@/platform/ports";

/** The shared stores' view of Node's built-in SQLite, so tests run the real SQL. */
export function nodeSql(db: DatabaseSync): SqlDatabase {
  // node:sqlite rows have no prototype; tests compare them with plain objects.
  const plain = <Row>(row: unknown) =>
    row ? ({ ...(row as object) } as Row) : null;
  return {
    run: (sql, ...params: SqlValue[]) => ({
      changes: Number(db.prepare(sql).run(...params).changes),
    }),
    get: <Row>(sql: string, ...params: SqlValue[]) =>
      plain<Row>(db.prepare(sql).get(...params)),
    all: <Row>(sql: string, ...params: SqlValue[]) =>
      db
        .prepare(sql)
        .all(...params)
        .map((row) => plain<Row>(row) as Row),
    exec: (sql) => db.exec(sql),
    transaction: (work) => {
      db.exec("BEGIN");
      try {
        work();
        db.exec("COMMIT");
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
    },
  };
}

/**
 * Encrypted databases as the phone keeps them, held in memory. Each remembers its key and
 * refuses another, as SQLCipher does. `encrypts: false` behaves like Expo Go.
 */
export class NodeDatabases implements EncryptedDatabases {
  readonly files = new Map<string, { db: DatabaseSync; key: string }>();
  constructor(private readonly encrypts = true) {}

  open(name: string, key: string) {
    if (!this.encrypts) {
      throw new Error(
        "This version of the app cannot encrypt records, so they are not kept on this phone.",
      );
    }
    let file = this.files.get(name);
    if (!file) {
      file = { db: new DatabaseSync(":memory:"), key };
      this.files.set(name, file);
    }
    if (file.key !== key) {
      throw new Error("The records on this phone could not be opened.");
    }
    return { db: nodeSql(file.db), close: () => {} };
  }

  remove(name: string) {
    this.files.get(name)?.db.close();
    this.files.delete(name);
  }
}
