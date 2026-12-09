import { fireEvent, screen, waitFor } from "@testing-library/react-native";

import { ChangesPanel } from "@/features/changes/ChangesPanel";

import { feed, json, serverEntry, signedInServices } from "../support/fakes";
import { renderWithServices } from "../support/render";

const MESSAGE =
  "SKE3H8Q2LM Confirmed. Ksh2,450.00 paid to NAIVAS WESTGATE on 14/11/26 at 6:42 PM.";

async function opened(routes: Record<string, () => Response>) {
  const services = await signedInServices(routes);
  await renderWithServices(<ChangesPanel />, services);
  // Records open once sign-in is known; the first sync runs straight away.
  await waitFor(() => expect(services.ledger.status().updating).toBe(false));
  return services;
}

test("a message added offline is saved on the phone until it can be sent", async () => {
  const services = await opened({});

  services.ledger.addChange("pasted_message", MESSAGE);

  expect(await screen.findByText("Saved on this phone")).toBeOnTheScreen();
  expect(
    screen.getByText(/1 change waiting, kept here until Jalada AI/),
  ).toBeOnTheScreen();
  expect(
    screen.getByRole("button", { name: /^Discard: SKE3H8Q2LM Confirmed/ }),
  ).toBeOnTheScreen();
});

test("once the server has it, the change says it is confirmed", async () => {
  const services = await opened({
    "/v1/evidence/text": () => json({ id: "e1" }, 201),
  });

  services.ledger.addChange("pasted_message", MESSAGE);

  expect(await screen.findByLabelText(/Confirmed\.$/)).toBeOnTheScreen();
  expect(screen.getByText(/has been confirmed/)).toBeOnTheScreen();
  const sent = services.calls.find((c) => c.url.endsWith("/v1/evidence/text"));
  expect(new Headers(sent?.init?.headers).get("Idempotency-Key")).toMatch(
    /^[0-9a-f-]{36}$/,
  );
});

test("an edit made from an older copy offers both sides", async () => {
  const entry = serverEntry();
  const services = await opened({
    "/v1/sync/entries": feed(entry),
    "/v1/categories": () =>
      json([{ slug: "transport", name: "Transport", direction: "out" }]),
    [`/v1/entries/${entry.id}`]: () =>
      json(
        {
          error: {
            code: "changed_elsewhere",
            message: "This entry was changed somewhere else.",
          },
          current: { ...entry, category_name: "Rent", version: 2 },
        },
        409,
      ),
  });

  services.ledger.editCategory(entry.id, "transport");

  expect(await screen.findByText(/Now: Rent\. Yours:/)).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole("button", { name: /^Keep theirs:/ }));
  await waitFor(() => expect(screen.queryByText(/Now: Rent\./)).toBeNull());
});
