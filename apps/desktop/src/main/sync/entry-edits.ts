import type { LocalChange, LocalEntry } from "@shared/records";

import type { ServerEntry } from "../store/entries";
import type { OpenStore } from "../store/local-store";
import { categoriesHere } from "./categories";
import { CHANGE_KINDS } from "./change-kinds";
import type { EntryCategory } from "./kinds/entry-category";

/**
 * A new category for an entry, made from the copy here: only for a confirmed entry, and
 * only a category that fits the way its money went.
 */
export function categoryEdit(
  store: OpenStore,
  entryId: string,
  slug: string,
): EntryCategory | null {
  const entry = store.entries.get(entryId);
  if (!entry || entry.status !== "confirmed") return null;
  const category = categoriesHere(store).find(
    (c) => c.slug === slug && c.direction === entry.direction,
  );
  if (!category) return null;
  // Edits still waiting go first, each moving the server's version on by one.
  const ahead = store.changes
    .waiting("entry_category")
    .filter((edit) => (edit as EntryCategory).entryId === entryId);
  const shown = ahead.length
    ? (ahead[ahead.length - 1] as EntryCategory).category
    : entry.category;
  if (category.slug === shown) return null;
  const version = entry.version ? entry.version + ahead.length : 0;
  return {
    entryId,
    category: category.slug,
    categoryName: category.name,
    counterparty: entry.counterparty,
    version,
  };
}

/** Entries as they will be once the server has the edits still waiting here. */
export function withPendingEdits(
  store: OpenStore,
  entries: LocalEntry[],
): LocalEntry[] {
  let shown = entries;
  for (const [name, kind] of Object.entries(CHANGE_KINDS)) {
    if (!kind.overlay) continue;
    for (const payload of store.changes.waiting(name)) {
      shown = shown.map((entry) => kind.overlay!(payload, entry));
    }
  }
  return shown;
}

export function describeChoice(
  kind: string,
  payload: unknown,
  conflict: unknown,
): LocalChange["choice"] {
  return (
    CHANGE_KINDS[kind]?.compare?.(payload, conflict as ServerEntry) ?? null
  );
}

/** The person keeps their edit over the one made elsewhere: it goes again from that copy. */
export function keepMine(store: OpenStore, id: string, newId: string): boolean {
  const refused = store.changes.refused(id);
  const rebase = refused && CHANGE_KINDS[refused.kind]?.rebase;
  if (!refused?.conflict || !rebase) return false;
  const payload = rebase(refused.payload, refused.conflict as ServerEntry);
  // A new request, so a new key: the server keeps its answer to the old one.
  store.changes.rebase(id, payload, newId);
  return true;
}

/** The person keeps the server's copy, which is already here: their edit is dropped. */
export function keepTheirs(store: OpenStore, id: string): boolean {
  return store.changes.refused(id)?.conflict
    ? store.changes.discard(id)
    : false;
}
