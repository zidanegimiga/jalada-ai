import type { Category } from "@shared/records";

import type { OpenStore } from "../store/local-store";
import type { Pull } from "./pull-types";

const KEPT_AS = "categories";

/**
 * Keeps the server's list of categories on this computer, so entries can be given one
 * offline. A failure keeps the last list.
 */
export async function refreshCategories({
  apiOrigin,
  store,
  fetch,
}: Pull): Promise<void> {
  try {
    const response = await fetch(new URL("/v1/categories", apiOrigin).href, {});
    if (!response.ok) return;
    const all = (await response.json()) as Category[];
    const usable = all
      .filter((c) => c.direction === "in" || c.direction === "out")
      .map(({ slug, name, direction }) => ({ slug, name, direction }));
    store.syncState.set(KEPT_AS, JSON.stringify(usable));
  } catch {
    // Offline or a bad answer: the list kept here still works.
  }
}

export function categoriesHere(store: OpenStore): Category[] {
  const kept = store.syncState.get(KEPT_AS);
  return kept ? (JSON.parse(kept) as Category[]) : [];
}
