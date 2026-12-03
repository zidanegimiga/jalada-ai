import type { Database, Statement } from "better-sqlite3-multiple-ciphers";

import type { SqlDatabase, SqlValue } from "@jalada/sync";

/**
 * The shared stores' view of a better-sqlite3 database (decision 0032). Statements are
 * prepared once and kept, since the same few run again and again while syncing.
 */
export function sqlDatabase(db: Database): SqlDatabase {
  const prepared = new Map<string, Statement<SqlValue[]>>();
  const statement = (sql: string) => {
    let found = prepared.get(sql);
    if (!found) {
      found = db.prepare<SqlValue[]>(sql);
      prepared.set(sql, found);
    }
    return found;
  };
  return {
    run: (sql, ...params) => ({
      changes: statement(sql).run(...params).changes,
    }),
    get: <Row>(sql: string, ...params: SqlValue[]) =>
      (statement(sql).get(...params) as Row | undefined) ?? null,
    all: <Row>(sql: string, ...params: SqlValue[]) =>
      statement(sql).all(...params) as Row[],
    exec: (sql) => {
      db.exec(sql);
    },
    transaction: (work) => db.transaction(work)(),
  };
}
