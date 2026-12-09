import type { LocalEntry } from "../records";

import type { ServerEntry } from "../store/entries";
import type { OpenStore } from "../store/open-store";

/** One file kept on this device, to be sent as a multipart form field (decision 0036). */
export type FileUpload = {
  field: string;
  /** Where the file is on this device, as the app's `readFile` understands it. */
  uri: string;
  name: string;
  type: string;
};

/** The request that carries one kind of change to the server: JSON, or one file. */
export type ChangeRequest =
  | { method: "POST" | "PATCH"; path: string; body: unknown }
  | { method: "POST"; path: string; file: FileUpload };

/**
 * One kind of change people can make on this device: how it is checked when made, shown
 * while it waits, and sent. A new kind is one more entry in CHANGE_KINDS; the optional parts
 * are for changes to something already on the server.
 */
export type ChangeKind<Payload> = {
  /** The payload if it is acceptable, or null. Window input is never trusted. */
  accept: (input: unknown) => Payload | null;
  summary: (payload: Payload) => string;
  request: (payload: Payload) => ChangeRequest;
  /** Keeps what the server answered, such as the entry with its new version. */
  accepted?: (answer: unknown, store: OpenStore, at: string) => void;
  /** Both sides in words when the server's copy changed since this was made. */
  compare?: (
    payload: Payload,
    current: ServerEntry,
  ) => { mine: string; theirs: string };
  /** The same change, made again from the server's current copy. */
  rebase?: (payload: Payload, current: ServerEntry) => Payload;
  /** How an entry looks with this change, while the server does not have it yet. */
  overlay?: (payload: Payload, entry: LocalEntry) => LocalEntry;
  /** Files on this device the change still needs, so the app keeps them until it is sent. */
  files?: (payload: Payload) => string[];
};
