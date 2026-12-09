import { fireEvent, screen, waitFor } from "@testing-library/react-native";

import { ReviewScreen } from "@/features/review/ReviewScreen";

import { json, serverEntry, signedInServices } from "../support/fakes";
import { NodeDatabases } from "../support/node-databases";
import { renderWithServices } from "../support/render";

const ENTRY = serverEntry({
  status: "needs_review",
  counterparty: "MAMA NJERI KIOSK",
  version: 3,
});
const queue =
  (ready = true) =>
  () =>
    json({ items: [{ entry: ENTRY, ready, evidence: null }] });

test("offline, confirming is saved on the phone with the version the person saw", async () => {
  const services = await signedInServices({ "/v1/review": queue() });
  await renderWithServices(<ReviewScreen />, services);
  await waitFor(() => expect(services.ledger.status().updating).toBe(false));

  await fireEvent.press(
    await screen.findByRole("button", { name: "Confirm MAMA NJERI KIOSK" }),
  );

  expect(await screen.findByText(/Saved on this phone\./)).toBeOnTheScreen();
  expect(services.ledger.waiting("entry_confirm")).toEqual([
    { entryId: ENTRY.id, counterparty: "MAMA NJERI KIOSK", version: 3 },
  ]);
  expect(screen.queryByRole("button", { name: /^Confirm/ })).toBeNull();
  expect(screen.getByText("0 payments are waiting for you.")).toBeOnTheScreen();
});

test("online, the confirmation reaches the server with its version", async () => {
  const services = await signedInServices({
    "/v1/review": queue(),
    [`/v1/entries/${ENTRY.id}/confirm`]: () =>
      json({ ...ENTRY, status: "confirmed", version: 4 }),
  });
  await renderWithServices(<ReviewScreen />, services);
  await waitFor(() => expect(services.ledger.status().updating).toBe(false));

  await fireEvent.press(
    await screen.findByRole("button", { name: "Confirm MAMA NJERI KIOSK" }),
  );

  await waitFor(() =>
    expect(services.ledger.changes()[0]?.state).toBe("confirmed"),
  );
  const sent = services.calls.find((c) => c.url.endsWith("/confirm"));
  expect(JSON.parse(String(sent?.init?.body))).toEqual({ version: 3 });
  expect(services.ledger.list(10, 0)[0]?.counterparty).toBe("MAMA NJERI KIOSK");
});

test("a payment that needs more detail points to the website", async () => {
  await renderWithServices(
    <ReviewScreen />,
    await signedInServices({ "/v1/review": queue(false) }),
  );

  expect(
    await screen.findByText(/Finish it on the Jalada AI website/),
  ).toBeOnTheScreen();
  expect(screen.queryByRole("button", { name: /^Confirm/ })).toBeNull();
});

test("where records are not kept on the phone, confirming goes straight to the server", async () => {
  const services = await signedInServices(
    {
      "/v1/review": queue(),
      [`/v1/entries/${ENTRY.id}/confirm`]: () =>
        json({ ...ENTRY, status: "confirmed" }),
    },
    new NodeDatabases(false),
  );
  await renderWithServices(<ReviewScreen />, services);

  await fireEvent.press(
    await screen.findByRole("button", { name: "Confirm MAMA NJERI KIOSK" }),
  );

  await waitFor(() =>
    expect(services.calls.some((c) => c.url.endsWith("/confirm"))).toBe(true),
  );
  expect(services.ledger.unsent()).toBe(0);
});
