import { fireEvent, screen, waitFor } from "@testing-library/react-native";

import { AddMessage } from "@/features/evidence/AddMessage";

import { json, signedInServices } from "../support/fakes";
import { NodeDatabases } from "../support/node-databases";
import { renderWithServices } from "../support/render";

const MESSAGE =
  "TBC4D7F1KP Confirmed. Ksh35,000.00 received from AMANI TRADERS on 2/12/26 at 9:15 AM.";

async function addMessage() {
  await fireEvent.changeText(
    await screen.findByLabelText("M-Pesa or bank message"),
    MESSAGE,
  );
  await fireEvent.press(screen.getByRole("button", { name: "Add message" }));
}

test("offline, a pasted message is saved on the phone to send later", async () => {
  const services = await signedInServices({});
  await renderWithServices(<AddMessage />, services);
  await waitFor(() => expect(services.ledger.status().updating).toBe(false));

  await addMessage();

  expect(await screen.findByText(/Saved on this phone/)).toBeOnTheScreen();
  expect(services.ledger.unsent()).toBe(1);
  expect(screen.getByLabelText("M-Pesa or bank message")).toHaveDisplayValue(
    "",
  );
});

test("where records are not kept on the phone, it goes straight to the server", async () => {
  const services = await signedInServices(
    { "/v1/evidence/text": () => json({ id: "e1" }, 201) },
    new NodeDatabases(false),
  );
  await renderWithServices(<AddMessage />, services);
  await screen.findByLabelText("M-Pesa or bank message");
  await waitFor(() =>
    expect(services.calls.some((c) => c.url.includes("/v1/sync"))).toBe(false),
  );

  await addMessage();

  expect(await screen.findByText(/Jalada AI is reading it/)).toBeOnTheScreen();
  const sent = services.calls.find((c) => c.url.endsWith("/v1/evidence/text"));
  expect(JSON.parse(String(sent?.init?.body))).toEqual({ text: MESSAGE });
});
