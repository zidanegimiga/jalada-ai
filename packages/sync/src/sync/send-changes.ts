import type { QueuedChange } from "../store/changes";
import type { ServerEntry } from "../store/entries";
import type { OpenStore } from "../store/open-store";
import { CHANGE_KINDS, type ChangeRequest } from "./change-kinds";
import { multipartBody } from "./multipart";

/** How sending ended: everything went, or it stopped and the rest waits for the next try. */
export type SendResult =
  | { outcome: "sent"; confirmed: number }
  | { outcome: "signed-out"; confirmed: number }
  | { outcome: "later"; confirmed: number };

type Send = {
  apiOrigin: string;
  token: string;
  store: OpenStore;
  fetch: (url: string, init: RequestInit) => Promise<Response>;
  /** Reads a file a change sends; without it, such changes are refused. */
  readFile?: (uri: string) => Promise<Uint8Array>;
  now: () => Date;
  /** A change moved to another state. */
  changed: () => void;
};

type Verdict = "confirmed" | "refused" | "later" | "signed-out";

type Outcome = {
  verdict: Verdict;
  problem: string;
  /** What the server answered when it accepted the change. */
  answer?: unknown;
  /** The server's copy, when the change was made from an older one. */
  current?: ServerEntry;
};

/** The API's answer to an edit made from an older copy than the server's. */
const CHANGED_ELSEWHERE = "changed_elsewhere";

/** Answers that pass by themselves: the change is sent again later with the same key. */
const PASSING = new Set(["still_running", "too_many_attempts"]);

/**
 * Sends the changes made on this device, oldest first, one at a time (decision 0029).
 * Each carries its id as the Idempotency-Key, so one sent again after a lost answer is
 * applied once. A refused change waits for the person and the rest carry on; anything that
 * passes by itself, like no connection, stops here and keeps the order.
 */
export async function sendChanges(send: Send): Promise<SendResult> {
  let confirmed = 0;
  for (
    let change = send.store.changes.next();
    change;
    change = send.store.changes.next()
  ) {
    send.store.changes.sending(change.id);
    send.changed();
    const { verdict, problem, answer, current } = await sendOne(send, change);
    const at = send.now().toISOString();
    if (verdict === "confirmed") {
      CHANGE_KINDS[change.kind]?.accepted?.(answer, send.store, at);
      send.store.changes.confirmed(change.id, at);
      confirmed += 1;
    } else if (verdict === "refused") {
      // Changed elsewhere: the server's copy is the truth until the person picks.
      if (current?.status === "confirmed") {
        send.store.entries.saveFromServer([current], at);
      }
      send.store.changes.needsAttention(
        change.id,
        problem,
        at,
        current ?? null,
      );
    } else {
      send.store.changes.later(change.id);
    }
    send.changed();
    if (verdict === "later" || verdict === "signed-out") {
      return { outcome: verdict, confirmed };
    }
  }
  return { outcome: "sent", confirmed };
}

/** The body and its type for one request: JSON, or a file read from this device. */
async function bodyOf(
  request: ChangeRequest,
  changeId: string,
  readFile: Send["readFile"],
): Promise<{ body: BodyInit; contentType: string } | { problem: string }> {
  if (!("file" in request)) {
    return {
      body: JSON.stringify(request.body),
      contentType: "application/json",
    };
  }
  if (!readFile) return { problem: "This device cannot send files." };
  let bytes: Uint8Array;
  try {
    bytes = await readFile(request.file.uri);
  } catch {
    return { problem: "The file is no longer on this device." };
  }
  const { body, contentType } = multipartBody(changeId, request.file, bytes);
  return { body: body as BodyInit, contentType };
}

async function sendOne(
  { apiOrigin, token, fetch, readFile }: Send,
  change: QueuedChange,
): Promise<Outcome> {
  const kind = CHANGE_KINDS[change.kind];
  if (!kind) {
    return {
      verdict: "refused",
      problem: "This version of the app cannot send this change.",
    };
  }
  const request = kind.request(change.payload);
  const content = await bodyOf(request, change.id, readFile);
  if ("problem" in content) {
    return { verdict: "refused", problem: content.problem };
  }
  let response: Response;
  try {
    response = await fetch(new URL(request.path, apiOrigin).href, {
      method: request.method,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": content.contentType,
        "Idempotency-Key": change.id,
      },
      body: content.body,
    });
  } catch {
    return { verdict: "later", problem: "" };
  }
  if (response.ok) {
    const answer: unknown = await response.json().catch(() => null);
    return { verdict: "confirmed", problem: "", answer };
  }
  if (response.status === 401) return { verdict: "signed-out", problem: "" };
  if (response.status >= 500) return { verdict: "later", problem: "" };
  const error = await errorOf(response);
  if (PASSING.has(error.code)) return { verdict: "later", problem: "" };
  return { verdict: "refused", problem: error.message, current: error.current };
}

async function errorOf(
  response: Response,
): Promise<{ code: string; message: string; current?: ServerEntry }> {
  const fallback = {
    code: "",
    message: "The server did not accept this change.",
  };
  try {
    const body = (await response.json()) as {
      error?: { code?: string; message?: string };
      current?: ServerEntry;
    };
    return {
      code: body.error?.code ?? "",
      message: body.error?.message ?? fallback.message,
      current:
        body.error?.code === CHANGED_ELSEWHERE ? body.current : undefined,
    };
  } catch {
    return fallback;
  }
}
