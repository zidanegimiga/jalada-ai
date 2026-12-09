import { storesOver, type OpenStore, type RecordsStore } from "@jalada/sync";

import type {
  Crypto,
  EncryptedDatabases,
  SecureStorage,
} from "@/platform/ports";

const ACCOUNT_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const KEY = /^[0-9a-f]{64}$/;

/** The account id comes from the server, but is checked anyway: it names a file and a key. */
function checked(accountId: string): string {
  if (!ACCOUNT_ID.test(accountId)) throw new Error("Not an account id.");
  return accountId;
}

const databaseName = (accountId: string) => `records-${accountId}.db`;
const keyName = (accountId: string) => `jalada.records-key.${accountId}`;

function hex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export type PhoneRecordsPorts = {
  databases: EncryptedDatabases;
  storage: SecureStorage;
  crypto: Crypto;
};

/**
 * One encrypted database per account on this phone, each with its own random key in secure
 * storage (decision 0035), so people sharing a phone never share records.
 *
 * Secure storage answers asynchronously and the shared stores open synchronously, so the
 * key is loaded with `prepare` before `open`.
 */
export class PhoneRecords implements RecordsStore {
  private readonly keys = new Map<string, string>();

  constructor(private readonly ports: PhoneRecordsPorts) {}

  /** Loads the account's key, making it on first use. */
  async prepare(accountId: string): Promise<void> {
    const id = checked(accountId);
    let key = await this.ports.storage.get(keyName(id));
    if (!key || !KEY.test(key)) {
      // A database without its key can never be opened again: start afresh.
      this.ports.databases.remove(databaseName(id));
      key = hex(this.ports.crypto.randomBytes(32));
      await this.ports.storage.set(keyName(id), key);
    }
    this.keys.set(id, key);
  }

  open(accountId: string): OpenStore {
    const id = checked(accountId);
    const key = this.keys.get(id);
    if (!key) throw new Error("The records on this phone are not ready yet.");
    const { db, close } = this.ports.databases.open(databaseName(id), key);
    try {
      return storesOver(db, close);
    } catch (error) {
      close();
      throw error;
    }
  }

  /** Signing out: the database and its key both go. Close the database first. */
  async forget(accountId: string): Promise<void> {
    const id = checked(accountId);
    this.keys.delete(id);
    this.ports.databases.remove(databaseName(id));
    await this.ports.storage.remove(keyName(id));
  }
}
