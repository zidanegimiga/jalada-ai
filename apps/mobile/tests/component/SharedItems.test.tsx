import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";

import { SharedItems } from "@/features/evidence/SharedItems";

import { signedInServices } from "../support/fakes";
import { renderWithServices } from "../support/render";

const MESSAGE =
  "TBC4D7F1KP Confirmed. Ksh1,200.00 sent to JUMA OTIENO 0712000000 on 3/12/26 at 7:05 PM.";

async function opened() {
  const services = await signedInServices({});
  await renderWithServices(<SharedItems />, services);
  await waitFor(() => expect(services.ledger.status().updating).toBe(false));
  return services;
}

test("a message shared from another app is shown and added only when asked", async () => {
  const services = await opened();

  await act(() => services.share.share({ kind: "text", text: MESSAGE }));

  expect(
    await screen.findByText("Add a message to your records?"),
  ).toBeOnTheScreen();
  expect(screen.getByText(MESSAGE)).toBeOnTheScreen();
  expect(services.ledger.unsent()).toBe(0);

  await fireEvent.press(screen.getByRole("button", { name: "Add" }));

  expect(await screen.findByText(/Saved on this phone/)).toBeOnTheScreen();
  expect(services.ledger.unsent()).toBe(1);
  expect(services.share.cleared).toBe(1);
});

test("a shared photo is kept and queued like one taken in the app", async () => {
  const services = await opened();

  await act(() =>
    services.share.share({
      kind: "file",
      file: { uri: "file:///shared/receipt.jpg", type: "image/jpeg" },
    }),
  );
  await fireEvent.press(await screen.findByRole("button", { name: "Add" }));

  await waitFor(() => expect(services.ledger.unsent()).toBe(1));
  expect(services.files.kept.size).toBe(1);
});

test("turning it down adds nothing", async () => {
  const services = await opened();

  await act(() => services.share.share({ kind: "text", text: MESSAGE }));
  await fireEvent.press(await screen.findByRole("button", { name: "Not now" }));

  expect(screen.queryByText(MESSAGE)).toBeNull();
  expect(services.ledger.unsent()).toBe(0);
  expect(services.share.cleared).toBe(1);
});
