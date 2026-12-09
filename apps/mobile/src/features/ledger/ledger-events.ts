import type { LedgerStatus } from "@jalada/sync";

/** What the sync tells the screens, which may not be mounted when it happens. */
export type LedgerEvent =
  | { type: "status"; status: LedgerStatus }
  | { type: "changes" }
  | { type: "failed"; message: string }
  | { type: "session-ended" };

/** A small publish and subscribe channel between the sync and React (observer). */
export class LedgerEvents {
  private readonly listeners = new Set<(event: LedgerEvent) => void>();

  on(listener: (event: LedgerEvent) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  emit(event: LedgerEvent): void {
    for (const listener of this.listeners) listener(event);
  }
}
