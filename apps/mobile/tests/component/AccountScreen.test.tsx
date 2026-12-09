import { fireEvent, screen, waitFor } from "@testing-library/react-native";

import { AccountScreen } from "@/features/account/AccountScreen";

import {
  ACCOUNT,
  feed,
  json,
  serverEntry,
  signedInServices,
} from "../support/fakes";
import { renderWithServices } from "../support/render";

test("says the records are kept on the phone, encrypted", async () => {
  await renderWithServices(<AccountScreen />, await signedInServices({}));

  expect(
    await screen.findByText(/kept on this phone, encrypted/),
  ).toBeOnTheScreen();
});

test("signing out deletes the records on the phone and their key", async () => {
  const services = await signedInServices({
    "/v1/sync/entries": feed(serverEntry()),
    "/v1/auth/logout": () => new Response(null, { status: 204 }),
  });
  await renderWithServices(<AccountScreen />, services);
  await screen.findByText(/kept on this phone, encrypted/);
  expect(services.databases.files.size).toBe(1);

  await fireEvent.press(screen.getByRole("button", { name: "Sign out" }));

  await waitFor(() => expect(services.databases.files.size).toBe(0));
  expect(services.storage.values.has(`jalada.records-key.${ACCOUNT.id}`)).toBe(
    false,
  );
});

test("a session the server ended signs out here and deletes the records", async () => {
  const services = await signedInServices({
    "/v1/sync/entries": () => new Response(null, { status: 401 }),
  });
  await renderWithServices(<AccountScreen />, services);

  await waitFor(() => expect(services.auth.current()).toBeNull());
  await waitFor(() => expect(services.databases.files.size).toBe(0));
});

test("reading with AI can be stopped from Account", async () => {
  let reads = 0;
  const services = await signedInServices({
    "/v1/account/model-consent": () =>
      json({ required: true, given: reads++ === 0, notice: "Gemini" }),
  });
  await renderWithServices(<AccountScreen />, services);

  await fireEvent.press(
    await screen.findByRole("button", { name: "Stop reading with AI" }),
  );

  expect(
    await screen.findByRole("button", { name: "Allow" }),
  ).toBeOnTheScreen();
  expect(
    services.calls.some(
      (call) =>
        call.init?.method === "DELETE" && call.url.endsWith("model-consent"),
    ),
  ).toBe(true);
});
