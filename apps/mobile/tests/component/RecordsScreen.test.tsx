import { screen } from "@testing-library/react-native";

import { RecordsScreen } from "@/features/records/RecordsScreen";

import { feed, json, serverEntry, signedInServices } from "../support/fakes";
import { NodeDatabases } from "../support/node-databases";
import { renderWithServices } from "../support/render";

test("records are copied to the phone and read from there", async () => {
  const services = await signedInServices({
    "/v1/sync/entries": feed(serverEntry()),
  });
  await renderWithServices(<RecordsScreen />, services);

  expect(await screen.findByText("NAIVAS WESTGATE")).toBeOnTheScreen();
  expect(screen.getByText(/Kept on this phone\. Updated/)).toBeOnTheScreen();
  expect(services.calls.some((c) => c.url.includes("/v1/entries"))).toBe(false);
});

test("offline, the phone says nothing has been copied yet", async () => {
  await renderWithServices(<RecordsScreen />, await signedInServices({}));

  expect(
    await screen.findByText(/Not copied from Jalada AI yet/),
  ).toBeOnTheScreen();
});

test("where records cannot be encrypted, they are read from the server", async () => {
  const services = await signedInServices(
    {
      "/v1/entries": () =>
        json({ items: [serverEntry({ counterparty: "KAMAU HARDWARE" })] }),
    },
    new NodeDatabases(false),
  );
  await renderWithServices(<RecordsScreen />, services);

  expect(await screen.findByText("KAMAU HARDWARE")).toBeOnTheScreen();
  expect(screen.getByText(/cannot encrypt records/)).toBeOnTheScreen();
  expect(services.databases.files.size).toBe(0);
});
