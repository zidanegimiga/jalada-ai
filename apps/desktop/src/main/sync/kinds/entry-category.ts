import type { ServerEntry } from "../../store/entries";
import type { ChangeKind } from "../kind-types";

/** A new category for an entry, made from the copy on this computer at `version`. */
export type EntryCategory = {
  entryId: string;
  category: string;
  categoryName: string;
  counterparty: string | null;
  /** 0 from a server older than entry versions: sent without one. */
  version: number;
};

const SLUG = /^[a-z0-9_]{1,40}$/;
const ID = /^[0-9a-f-]{36}$/;

const text = (value: unknown, longest: number): value is string =>
  typeof value === "string" && value.length > 0 && value.length <= longest;

function accept(input: unknown): EntryCategory | null {
  const p = (input ?? {}) as Partial<Record<keyof EntryCategory, unknown>>;
  const fits =
    text(p.entryId, 36) &&
    ID.test(p.entryId) &&
    text(p.category, 40) &&
    SLUG.test(p.category) &&
    text(p.categoryName, 80) &&
    (p.counterparty === null || text(p.counterparty, 200)) &&
    Number.isInteger(p.version) &&
    (p.version as number) >= 0;
  return fits ? (p as EntryCategory) : null;
}

const isEntry = (answer: unknown): answer is ServerEntry =>
  typeof (answer as ServerEntry | null)?.id === "string";

/** Changing what an entry was for. The server keeps it only if nothing changed it since. */
export const entryCategory: ChangeKind<EntryCategory> = {
  accept,
  summary: ({ counterparty, categoryName }) =>
    `${counterparty ?? "Entry"}: category to ${categoryName}`,
  request: ({ entryId, category, version }) => ({
    method: "PATCH",
    path: `/v1/entries/${entryId}`,
    body: version > 0 ? { category, version } : { category },
  }),
  accepted: (answer, store, at) => {
    if (isEntry(answer) && answer.status === "confirmed") {
      store.entries.saveFromServer([answer], at);
    }
  },
  compare: (payload, current) => ({
    mine: payload.categoryName,
    theirs: current.category_name ?? "No category",
  }),
  rebase: (payload, current) => ({ ...payload, version: current.version ?? 0 }),
  overlay: (payload, entry) =>
    entry.id === payload.entryId
      ? {
          ...entry,
          category: payload.category,
          categoryName: payload.categoryName,
          pending: true,
        }
      : entry,
};
