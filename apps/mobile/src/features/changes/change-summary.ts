import type { ChangeState, LocalChange } from "@jalada/sync";

/** Where each change made on the phone is, in the words the screen uses (decision 0035). */
export const STATE_TEXT: Record<ChangeState, string> = {
  saved: "Saved on this phone",
  sending: "Sending",
  confirmed: "Confirmed",
  needs_attention: "Needs attention",
};

/** The groups the panel shows, most urgent first. */
export type ChangeGroups = {
  needsAttention: LocalChange[];
  waiting: LocalChange[];
  confirmed: LocalChange[];
};

export function groupChanges(changes: LocalChange[]): ChangeGroups {
  return {
    needsAttention: changes.filter((c) => c.state === "needs_attention"),
    waiting: changes.filter(
      (c) => c.state === "saved" || c.state === "sending",
    ),
    confirmed: changes.filter((c) => c.state === "confirmed"),
  };
}

const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

/** One line on where things stand: what needs the person, what is waiting, or that all went. */
export function changeSummary(groups: ChangeGroups): string {
  const parts: string[] = [];
  if (groups.needsAttention.length > 0) {
    parts.push(
      `${plural(groups.needsAttention.length, "change needs", "changes need")} your attention`,
    );
  }
  if (groups.waiting.length > 0) {
    const when = groups.waiting.some((c) => c.state === "sending")
      ? "sending now"
      : "kept here until Jalada AI can be reached";
    parts.push(
      `${plural(groups.waiting.length, "change", "changes")} waiting, ${when}`,
    );
  }
  if (parts.length > 0) return `${parts.join(". ")}.`;
  return "Everything you added on this phone has been confirmed.";
}
