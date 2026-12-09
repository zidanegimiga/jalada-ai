import type { SqlDatabase, SqlValue } from "@jalada/sync";
import * as SQLite from "expo-sqlite";

import type { EncryptedDatabases } from "../ports";

const KEY = /^[0-9a-f]{64}$/;

/** The shared stores' view of an expo-sqlite database. */
function sqlDatabase(db: SQLite.SQLiteDatabase): SqlDatabase {
  return {
    run: (sql, ...params: SqlValue[]) => ({
      changes: db.runSync(sql, params).changes,
    }),
    get: <Row>(sql: string, ...params: SqlValue[]) =>
      db.getFirstSync<Row>(sql, params),
    all: <Row>(sql: string, ...params: SqlValue[]) =>
      db.getAllSync<Row>(sql, params),
    exec: (sql) => db.execSync(sql),
    transaction: (work) => db.withTransactionSync(work),
  };
}

/** Only SQLCipher answers this; plain SQLite returns no row. */
function hasCipher(db: SQLite.SQLiteDatabase): boolean {
  try {
    return !!db.getFirstSync<{ cipher_version?: string }>(
      "PRAGMA cipher_version",
    )?.cipher_version;
  } catch {
    return false;
  }
}

/**
 * expo-sqlite built with SQLCipher (decision 0035). Expo Go ships it without SQLCipher,
 * where a key would be ignored, so the cipher is checked before anything is written.
 */
export const sqlcipherDatabases: EncryptedDatabases = {
  open(name, key) {
    if (!KEY.test(key)) throw new Error("The database key is not valid.");
    const db = SQLite.openDatabaseSync(name);
    if (!hasCipher(db)) {
      db.closeSync();
      throw new Error(
        "This version of the app cannot encrypt records, so they are not kept on this phone.",
      );
    }
    try {
      db.execSync(`PRAGMA key = "x'${key}'"`);
      // Reading anything proves the key; a wrong one fails here, not halfway through.
      db.getFirstSync("SELECT count(*) FROM sqlite_master");
    } catch {
      db.closeSync();
      throw new Error("The records on this phone could not be opened.");
    }
    // Deleted rows are overwritten, not left readable in free pages.
    db.execSync(
      "PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA secure_delete = ON;",
    );
    return { db: sqlDatabase(db), close: () => db.closeSync() };
  },
  remove(name) {
    try {
      SQLite.deleteDatabaseSync(name);
    } catch {
      // Never made, or already gone.
    }
  },
};
