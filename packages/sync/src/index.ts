/**
 * Keeping a person's records on a device and in step with the server (decisions 0029 and
 * 0032): the local tables, the queue of changes made offline, and the change feed. Each app
 * brings its own SQLite library through `SqlDatabase`.
 */
export type {
  Category,
  ChangeState,
  LedgerStatus,
  LocalChange,
  LocalEntry,
} from "./records";

export type { SqlDatabase, SqlValue } from "./store/sql";
export {
  storesOver,
  type OpenStore,
  type RecordsStore,
} from "./store/open-store";
export type { ServerEntry } from "./store/entries";
export { LATEST } from "./store/migrations";

export {
  CHANGE_KINDS,
  type ChangeKind,
  type FileUpload,
} from "./sync/change-kinds";
export { multipartBody } from "./sync/multipart";
export { LedgerSync } from "./sync/ledger-sync";
export { sendChanges } from "./sync/send-changes";
export { LAST_PULLED, pullLedger, type PullResult } from "./sync/pull-ledger";
export { FEED_POSITION, followFeed } from "./sync/follow-feed";
export { copyWholeLedger } from "./sync/copy-ledger";
