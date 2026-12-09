import type { ChangeState, LocalChange } from "../records";
import { toLocalChange, type DescribeChoice } from "./change-rows";
import type { SqlDatabase } from "./sql";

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
 * Changes made on this device, kept in its database until the server has them (decision
 * 0029). Each keeps its id from start to end: it is the Idempotency-Key, so a change sent
 * twice after a dropped reply is applied once.
 */
export class ChangeStore {
  constructor(private readonly db: SqlDatabase) {}

  add(change: NewChange): void {
    this.db.run(
      `INSERT INTO changes (id, kind, payload, summary, state, created_at)
         VALUES (?, ?, ?, ?, 'saved', ?)`,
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
    const row = this.db.get<{
      id: string;
      kind: string;
      payload: string;
      attempts: number;
    }>(`SELECT id, kind, payload, attempts FROM changes
         WHERE state IN ('saved', 'sending') ORDER BY seq LIMIT 1`);
    return row ? { ...row, payload: JSON.parse(row.payload) } : null;
  }

  sending(id: string): void {
    this.db.run(
      "UPDATE changes SET state = 'sending', attempts = attempts + 1 WHERE id = ?",
      id,
    );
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
    this.db.run(
      "UPDATE changes SET conflict = ? WHERE id = ?",
      conflict === null ? null : JSON.stringify(conflict),
      id,
    );
  }

  /** A change that needs attention, with the server's copy if it conflicted. */
  refused(
    id: string,
  ): { kind: string; payload: unknown; conflict: unknown } | null {
    const row = this.db.get<{
      kind: string;
      payload: string;
      conflict: string | null;
    }>(
      `SELECT kind, payload, conflict FROM changes
         WHERE id = ? AND state = 'needs_attention'`,
      id,
    );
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
    this.db.run(
      `UPDATE changes SET id = ?, payload = ?, state = 'saved', problem = NULL,
           conflict = NULL, settled_at = NULL
         WHERE id = ? AND state = 'needs_attention'`,
      newId,
      JSON.stringify(payload),
      id,
    );
  }

  /** Payloads of one kind not accepted yet, refused ones too: they may still be sent. */
  notAccepted(kind: string): unknown[] {
    return this.db
      .all<{ payload: string }>(
        `SELECT payload FROM changes
         WHERE kind = ? AND state != 'confirmed' ORDER BY seq`,
        kind,
      )
      .map((row) => JSON.parse(row.payload));
  }

  /** Payloads of one kind the server does not have yet, oldest first. */
  waiting(kind: string): unknown[] {
    return this.db
      .all<{ payload: string }>(
        `SELECT payload FROM changes
         WHERE kind = ? AND state IN ('saved', 'sending') ORDER BY seq`,
        kind,
      )
      .map((row) => JSON.parse(row.payload));
  }

  /**
   * The person asks for a refused change to go again. It keeps its place, so it still goes
   * in the order it was made; if refused again, it is set aside again and the rest go on.
   * It takes a new id: the server keeps its answer to the old one, and would only repeat it.
   */
  tryAgain(id: string, newId: string): boolean {
    return (
      this.db.run(
        `UPDATE changes SET id = ?, state = 'saved', problem = NULL, settled_at = NULL
           WHERE id = ? AND state = 'needs_attention' AND conflict IS NULL`,
        newId,
        id,
      ).changes === 1
    );
  }

  /**
   * The person drops a change the server has not taken. One on its way cannot be dropped:
   * the server may already have it.
   */
  discard(id: string): boolean {
    return (
      this.db.run(
        "DELETE FROM changes WHERE id = ? AND state IN ('saved', 'needs_attention')",
        id,
      ).changes === 1
    );
  }

  /** Sent changes are in the ledger now; the list only keeps them for a while. */
  clearSentBefore(at: string): void {
    this.db.run(
      "DELETE FROM changes WHERE state = 'confirmed' AND settled_at < ?",
      at,
    );
  }

  /** Newest first, for the screen. */
  list(limit = 50, describe: DescribeChoice = () => null): LocalChange[] {
    return this.db
      .all(
        `SELECT id, kind, payload, summary, state, problem, conflict, created_at
         FROM changes ORDER BY seq DESC LIMIT ?`,
        limit,
      )
      .map((row) => toLocalChange(row, describe));
  }

  /** Changes the server does not have yet: lost if the person signs out now. */
  unsent(): number {
    return (
      this.db.get<{ n: number }>(
        "SELECT count(*) AS n FROM changes WHERE state IN ('saved', 'sending')",
      )?.n ?? 0
    );
  }

  private settle(
    id: string,
    state: ChangeState,
    problem: string | null,
    at: string | null,
  ): void {
    this.db.run(
      "UPDATE changes SET state = ?, problem = ?, settled_at = ? WHERE id = ?",
      state,
      problem,
      at,
      id,
    );
  }
}
