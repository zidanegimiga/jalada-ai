import type { LocalChange } from "@jalada/sync";

import { changeSummary, groupChanges } from "@/features/changes/change-summary";

const change = (
  state: LocalChange["state"],
  id: string = state,
): LocalChange => ({
  id,
  summary: "Confirmed. Ksh100.00 paid to KAMAU SHOP.",
  state,
  problem: null,
  choice: null,
  createdAt: "2026-12-09T08:00:00.000Z",
});

test("says what needs the person first, then what is waiting", () => {
  const groups = groupChanges([
    change("needs_attention"),
    change("saved", "a"),
    change("saved", "b"),
  ]);

  expect(changeSummary(groups)).toBe(
    "1 change needs your attention. 2 changes waiting, kept here until Jalada AI can be reached.",
  );
});

test("says when a change is on its way", () => {
  expect(changeSummary(groupChanges([change("sending")]))).toBe(
    "1 change waiting, sending now.",
  );
});

test("says when everything has been confirmed", () => {
  expect(changeSummary(groupChanges([change("confirmed")]))).toBe(
    "Everything you added on this phone has been confirmed.",
  );
});
