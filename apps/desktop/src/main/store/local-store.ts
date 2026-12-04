import { rmSync } from "node:fs";
import { join } from "node:path";

import { storesOver, type OpenStore, type RecordsStore } from "@jalada/sync";

import { openDatabase } from "./database";
import { forgetKey, loadOrCreateKey, type KeyProtector } from "./key";
import { sqlDatabase } from "./sql-adapter";

const ACCOUNT_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export type { OpenStore };

/**
 * Where each person's encrypted database and sealed key live, under the app's own data
 * folder: one database and one key per account, so people sharing a computer never share
 * records (decision 0029).
 */
export class LocalStore implements RecordsStore {
  constructor(
    private readonly folder: string,
    private readonly protector: KeyProtector,
  ) {}

  open(accountId: string): OpenStore {
    const { database, key } = this.files(accountId);
    const db = openDatabase(database, loadOrCreateKey(key, this.protector));
    try {
      return storesOver(sqlDatabase(db), () => db.close());
    } catch (error) {
      db.close();
      throw error;
    }
  }

  /** Signing out: the database, its write-ahead log and the key all go. */
  forget(accountId: string): void {
    const { database, key } = this.files(accountId);
    for (const file of [database, `${database}-wal`, `${database}-shm`]) {
      rmSync(file, { force: true });
    }
    forgetKey(key);
  }

  /** The account id comes from the server, but is checked anyway: it becomes a file name. */
  private files(accountId: string) {
    if (!ACCOUNT_ID.test(accountId)) throw new Error("Not an account id.");
    return {
      database: join(this.folder, "records", `${accountId}.db`),
      key: join(this.folder, "keys", `${accountId}.key`),
    };
  }
}
