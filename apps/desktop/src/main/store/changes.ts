import type { Database } from "better-sqlite3-multiple-ciphers";

import type { ChangeState, LocalChange } from "@shared/records";

import { toLocalChange, type DescribeChoice } from "./change-rows";

/** A change waiting to be sent, as the sender needs it. */
export type QueuedChange = {
  id: string;
  kind: string;
  payload: unknown;
  attempts: number;
};

type NewChange = {
  id: string;
  kind: string;
  payload: unknown;
  summary: string;
  createdAt: string;
};

/**
 * Changes made on this computer, kept in its database until the server has them (decision
 * 0029). Each keeps its id from start to end: it is the Idempotency-Key, so a change sent
 * twice after a dropped reply is applied once.
 */
export class ChangeStore {
  constructor(private readonly db: Database) {}

  add(change: NewChange): void {
    this.db
      .prepare(
        `INSERT INTO changes (id, kind, payload, summary, state, created_at)
         VALUES (?, ?, ?, ?, 'saved', ?)`,
      )
      .run(
        change.id,
        change.kind,
        JSON.stringify(change.payload),
        change.summary,
        change.createdAt,
      );
  }

  /**
   * The oldest change not yet accepted. One left "sending" was cut off by a closed app or a
   * dropped connection; it goes again with the same key.
   */
  next(): QueuedChange | null {
    const row = this.db
      .prepare(
        `SELECT id, kind, payload, attempts FROM changes
         WHERE state IN ('saved', 'sending') ORDER BY seq LIMIT 1`,
      )
      .get() as
      | { id: string; kind: string; payload: string; attempts: number }
      | undefined;
    return row ? { ...row, payload: JSON.parse(row.payload) } : null;
  }

  sending(id: string): void {
    this.db
      .prepare(
        "UPDATE changes SET state = 'sending', attempts = attempts + 1 WHERE id = ?",
      )
      .run(id);
  }

  /** Not sent this time, for a reason that passes: it waits for the next try. */
  later(id: string): void {
    this.settle(id, "saved", null, null);
  }

  confirmed(id: string, at: string): void {
    this.settle(id, "confirmed", null, at);
  }

  /** Refused. `conflict` is the server's copy when the change was made from an older one. */
  needsAttention(
    id: string,
    problem: string,
    at: string,
    conflict: unknown = null,
  ): void {
    this.settle(id, "needs_attention", problem, at);
    this.db
      .prepare("UPDATE changes SET conflict = ? WHERE id = ?")
      .run(conflict === null ? null : JSON.stringify(conflict), id);
  }

  /** A change that needs attention, with the server's copy if it conflicted. */
  refused(
    id: string,
  ): { kind: string; payload: unknown; conflict: unknown } | null {
    const row = this.db
      .prepare(
        `SELECT kind, payload, conflict FROM changes
         WHERE id = ? AND state = 'needs_attention'`,
      )
      .get(id) as
      { kind: string; payload: string; conflict: string | null } | undefined;
    if (!row) return null;
    return {
      kind: row.kind,
      payload: JSON.parse(row.payload),
      conflict: row.conflict === null ? null : JSON.parse(row.conflict),
    };
  }

  /**
   * The person keeps their change over the server's: it goes again, made from the new copy,
   * and so as a new request with a new id.
   */
  rebase(id: string, payload: unknown, newId: string): void {
    this.db
      .prepare(
        `UPDATE changes SET id = ?, payload = ?, state = 'saved', problem = NULL,
           conflict = NULL, settled_at = NULL
         WHERE id = ? AND state = 'needs_attention'`,
      )
      .run(newId, JSON.stringify(payload), id);
  }

  /** Payloads of one kind the server does not have yet, oldest first. */
  waiting(kind: string): unknown[] {
    return this.db
      .prepare(
        `SELECT payload FROM changes
         WHERE kind = ? AND state IN ('saved', 'sending') ORDER BY seq`,
      )
      .all(kind)
      .map((row) => JSON.parse((row as { payload: string }).payload));
  }

  /**
   * The person asks for a refused change to go again. It keeps its place, so it still goes
   * in the order it was made; if refused again, it is set aside again and the rest go on.
   * It takes a new id: the server keeps its answer to the old one, and would only repeat it.
   */
  tryAgain(id: string, newId: string): boolean {
    return (
      this.db
        .prepare(
          `UPDATE changes SET id = ?, state = 'saved', problem = NULL, settled_at = NULL
           WHERE id = ? AND state = 'needs_attention' AND conflict IS NULL`,
        )
        .run(newId, id).changes === 1
    );
  }

  /**
   * The person drops a change the server has not taken. One on its way cannot be dropped:
   * the server may already have it.
   */
  discard(id: string): boolean {
    return (
      this.db
        .prepare(
          "DELETE FROM changes WHERE id = ? AND state IN ('saved', 'needs_attention')",
        )
        .run(id).changes === 1
    );
  }

  /** Sent changes are in the ledger now; the list only keeps them for a while. */
  clearSentBefore(at: string): void {
    this.db
      .prepare(
        "DELETE FROM changes WHERE state = 'confirmed' AND settled_at < ?",
      )
      .run(at);
  }

  /** Newest first, for the window. */
  list(limit = 50, describe: DescribeChoice = () => null): LocalChange[] {
    return this.db
      .prepare(
        `SELECT id, kind, payload, summary, state, problem, conflict, created_at
         FROM changes ORDER BY seq DESC LIMIT ?`,
      )
      .all(limit)
      .map((row) => toLocalChange(row, describe));
  }

  /** Changes the server does not have yet: lost if the person signs out now. */
  unsent(): number {
    return (
      this.db
        .prepare(
          "SELECT count(*) AS n FROM changes WHERE state IN ('saved', 'sending')",
        )
        .get() as { n: number }
    ).n;
  }

  private settle(
    id: string,
    state: ChangeState,
    problem: string | null,
    at: string | null,
  ): void {
    this.db
      .prepare(
        "UPDATE changes SET state = ?, problem = ?, settled_at = ? WHERE id = ?",
      )
      .run(state, problem, at, id);
  }
}
