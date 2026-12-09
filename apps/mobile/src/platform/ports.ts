/**
 * What the app needs from the phone, as ports (decision 0031). Features depend on these,
 * never on Expo modules, so they can be tested without a phone and a module can be swapped
 * by writing one adapter in platform/expo and changing the composition root.
 */

import type { SqlDatabase } from "@jalada/sync";

/** Small secrets, such as the session token, in the Android Keystore or iOS Keychain. */
export type SecureStorage = {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
};

/**
 * Opens a page of the web app in the system browser and waits until it sends the person back
 * to `returnTo`. Resolves with the address it came back on, or null when the person closed
 * the browser first.
 */
export type SignInBrowser = {
  open(url: string, returnTo: string): Promise<string | null>;
};

/** Random bytes and hashing, from the phone's own secure sources. */
export type Crypto = {
  randomBytes(count: number): Uint8Array;
  sha256(text: string): Promise<Uint8Array>;
  /** A random version 4 UUID, used for change ids, which are also Idempotency-Keys. */
  uuid(): string;
};

/** The network, as `fetch` offers it. Only the API client is given this. */
export type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

/** An open database, through the port the shared sync code uses (decision 0032). */
export type OpenDatabase = { db: SqlDatabase; close(): void };

/**
 * The phone's encrypted SQLite databases (decision 0035). `open` throws when the database
 * cannot be encrypted, or the key does not open it, so records are never kept in plain text.
 */
export type EncryptedDatabases = {
  /** Opens or makes the database `name` with a raw 256-bit key, as 64 hex characters. */
  open(name: string, key: string): OpenDatabase;
  /** Deletes the database and anything SQLite keeps beside it. */
  remove(name: string): void;
};

/** A photo or file the person picked, still where the system put it. */
export type PickedFile = { uri: string; type: string };

/** What came back from the camera or picker. */
export type Picked =
  | { outcome: "picked"; file: PickedFile }
  | { outcome: "cancelled" }
  | { outcome: "denied" };

/** The system camera and photo picker (decision 0036). */
export type PhotoPicker = {
  /** Asks for the camera only now, when the person has chosen to take a photo. */
  takePhoto(): Promise<Picked>;
  choosePhoto(): Promise<Picked>;
};

/**
 * The app's own folder, where photos wait until the server has them (decision 0036).
 * Copying and deleting are synchronous, so a photo is never cleared away between being
 * kept and being queued.
 */
export type FileVault = {
  /** Copies a picked file into the folder, and returns where the copy is. */
  keep(file: PickedFile): string;
  read(uri: string): Promise<Uint8Array>;
  /** Deletes every file in the folder except these. */
  keepOnly(uris: string[]): void;
};

/** Something shared into the app from another app's Share menu. */
export type SharedItem =
  { kind: "text"; text: string } | { kind: "file"; file: PickedFile };

/** What other apps share into Jalada AI (decision 0036). */
export type ShareInbox = {
  /** Calls `received` each time something is shared in. Returns a way to stop listening. */
  listen(received: (items: SharedItem[]) => void): () => void;
  /** Forgets what was shared, once it has been added or turned down. */
  clear(): void;
};
