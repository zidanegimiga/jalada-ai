import type { ChangeState, LocalChange } from "@shared/records";

/** Both sides of a conflict in words, from the kind of change; null when there is none. */
export type DescribeChoice = (
  kind: string,
  payload: unknown,
  conflict: unknown,
) => LocalChange["choice"];

/** A row of the changes table as the window shows it. */
export function toLocalChange(
  row: unknown,
  describe: DescribeChoice,
): LocalChange {
  const r = row as {
    id: string;
    kind: string;
    payload: string;
    summary: string;
    state: ChangeState;
    problem: string | null;
    conflict: string | null;
    created_at: string;
  };
  const choice =
    r.conflict === null
      ? null
      : describe(r.kind, JSON.parse(r.payload), JSON.parse(r.conflict));
  return {
    id: r.id,
    summary: r.summary,
    state: r.state,
    problem: r.problem,
    choice,
    createdAt: r.created_at,
  };
}
