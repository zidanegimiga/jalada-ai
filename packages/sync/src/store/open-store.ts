import { ChangeStore } from "./changes";
import { EntryStore } from "./entries";
import { migrate } from "./migrations";
import type { SqlDatabase } from "./sql";
import { SyncState } from "./sync-state";

/** One person's records on this device, open while they are signed in. */
export type OpenStore = {
  entries: EntryStore;
  changes: ChangeStore;
  syncState: SyncState;
  close: () => void;
};

/** Where each app keeps one database per account (decision 0029). */
export type RecordsStore = {
  /** Opens the person's records, making them on first use. Throws if they cannot be kept. */
  open: (accountId: string) => OpenStore;
};

/** The stores over an open database, with its tables brought up to date first. */
export function storesOver(db: SqlDatabase, close: () => void): OpenStore {
  migrate(db);
  return {
    entries: new EntryStore(db),
    changes: new ChangeStore(db),
    syncState: new SyncState(db),
    close,
  };
}
