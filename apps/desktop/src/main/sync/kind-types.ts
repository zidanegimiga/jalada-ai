import type { LocalEntry } from "@shared/records";

import type { ServerEntry } from "../store/entries";
import type { OpenStore } from "../store/local-store";

/** The request that carries one kind of change to the server. */
export type ChangeRequest = {
  method: "POST" | "PATCH";
  path: string;
  body: unknown;
};

/**
 * One kind of change people can make on this computer: how it is checked when made, shown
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
};
