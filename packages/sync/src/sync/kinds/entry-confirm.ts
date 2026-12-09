import type { ServerEntry } from "../../store/entries";
import type { ChangeKind } from "../kind-types";

/** Confirming an entry that needed a look, made from the copy the person saw at `version`. */
export type EntryConfirm = {
  entryId: string;
  counterparty: string | null;
  /** 0 from a server older than entry versions: sent without one. */
  version: number;
};

const ID = /^[0-9a-f-]{36}$/;

function accept(input: unknown): EntryConfirm | null {
  const p = (input ?? {}) as Partial<Record<keyof EntryConfirm, unknown>>;
  const fits =
    typeof p.entryId === "string" &&
    ID.test(p.entryId) &&
    (p.counterparty === null ||
      (typeof p.counterparty === "string" &&
        p.counterparty.length > 0 &&
        p.counterparty.length <= 200)) &&
    Number.isInteger(p.version) &&
    (p.version as number) >= 0;
  return fits
    ? {
        entryId: p.entryId as string,
        counterparty: p.counterparty as string | null,
        version: p.version as number,
      }
    : null;
}

const isEntry = (answer: unknown): answer is ServerEntry =>
  typeof (answer as ServerEntry | null)?.id === "string";

/**
 * Confirming a payment from Needs a look, so it counts in the records. The server keeps it
 * only if nobody changed the entry since the person looked at it.
 */
export const entryConfirm: ChangeKind<EntryConfirm> = {
  accept,
  summary: ({ counterparty }) => `${counterparty ?? "Payment"}: confirmed`,
  request: ({ entryId, version }) => ({
    method: "POST",
    path: `/v1/entries/${entryId}/confirm`,
    body: version > 0 ? { version } : {},
  }),
  accepted: (answer, store, at) => {
    if (isEntry(answer) && answer.status === "confirmed") {
      store.entries.saveFromServer([answer], at);
    }
  },
  compare: (_payload, current) => ({
    mine: "confirmed as you saw it",
    theirs:
      current.status === "confirmed"
        ? "already confirmed"
        : "changed since you looked",
  }),
  rebase: (payload, current) => ({ ...payload, version: current.version ?? 0 }),
};
