import { fireEvent, screen } from "@testing-library/react-native";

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

const many = (count: number) =>
  Array.from({ length: count }, (_, n) =>
    serverEntry({
      id: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
      counterparty: n === 7 ? "KAMAU HARDWARE" : `SHOP ${n}`,
      occurred_on: `2026-${String(1 + (n % 12)).padStart(2, "0")}-10`,
    }),
  );

test("searching narrows the records on the phone, offline", async () => {
  const services = await signedInServices({
    "/v1/sync/entries": feed(...many(10)),
  });
  await renderWithServices(<RecordsScreen />, services);
  await screen.findByText("SHOP 1");

  await fireEvent.changeText(screen.getByLabelText("Search records"), "kamau");

  expect(await screen.findByText("KAMAU HARDWARE")).toBeOnTheScreen();
  expect(screen.queryByText("SHOP 1")).toBeNull();

  await fireEvent.changeText(screen.getByLabelText("Search records"), "50%");
  expect(
    await screen.findByText("Nothing matches that search."),
  ).toBeOnTheScreen();
});

test("records come fifty at a time, with more on request", async () => {
  const services = await signedInServices({
    "/v1/sync/entries": feed(...many(60)),
  });
  await renderWithServices(<RecordsScreen />, services);

  const more = await screen.findByRole("button", { name: "Show more" });
  expect(screen.getAllByText(/^SHOP \d+$|^KAMAU HARDWARE$/)).toHaveLength(50);

  await fireEvent.press(more);

  expect(screen.getAllByText(/^SHOP \d+$|^KAMAU HARDWARE$/)).toHaveLength(60);
  expect(screen.queryByRole("button", { name: "Show more" })).toBeNull();
});
