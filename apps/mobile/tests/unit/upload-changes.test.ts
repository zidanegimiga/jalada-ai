import { LedgerSync, multipartBody } from "@jalada/sync";

import { PhoneRecords } from "@/features/ledger/phone-records";

import {
  ACCOUNT,
  CONFIG,
  fakeFetch,
  json,
  MemoryStorage,
  nodeCrypto,
} from "../support/fakes";
import { NodeDatabases } from "../support/node-databases";

const PHOTO = { uri: "file:///app/receipts/one.jpg", type: "image/jpeg" };
// The first bytes of a JPEG, which is all the server looks at to know the type.
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);

async function setUp(
  routes: Record<string, () => Response>,
  readFile = async (_uri: string) => JPEG,
) {
  const records = new PhoneRecords({
    databases: new NodeDatabases(),
    storage: new MemoryStorage(),
    crypto: nodeCrypto,
  });
  await records.prepare(ACCOUNT.id);
  const network = fakeFetch(routes);
  const ledger = new LedgerSync({
    apiOrigin: CONFIG.apiOrigin,
    store: records,
    fetch: network.fetch,
    token: () => "t",
    sessionEnded: () => {},
    changed: () => {},
    changesChanged: () => {},
    newId: () => nodeCrypto.uuid(),
    failed: () => {},
    readFile,
  });
  ledger.switchTo({ id: ACCOUNT.id });
  await ledger.pull();
  return { ledger, calls: network.calls };
}

test("only photos and PDFs the server reads are accepted", async () => {
  const { ledger } = await setUp({});

  expect(ledger.addChange("photo_receipt", PHOTO)).toBe(true);
  expect(
    ledger.addChange("photo_receipt", { ...PHOTO, type: "image/gif" }),
  ).toBe(false);
  expect(ledger.addChange("photo_receipt", { type: "image/jpeg" })).toBe(false);
});

test("a photo is sent as a file, with the change id as its Idempotency-Key", async () => {
  const { ledger, calls } = await setUp({
    "/v1/evidence": () => json({ id: "e1" }, 201),
  });

  ledger.addChange("photo_receipt", PHOTO);
  await ledger.pull();

  const sent = calls.find((c) => c.url.endsWith("/v1/evidence"));
  const headers = new Headers(sent?.init?.headers);
  const key = headers.get("Idempotency-Key");
  expect(headers.get("Content-Type")).toBe(
    `multipart/form-data; boundary=jalada-${key}`,
  );
  const body = new TextDecoder("latin1").decode(sent?.init?.body as Uint8Array);
  expect(body).toContain('name="file"; filename="receipt.jpg"');
  expect(body).toContain("Content-Type: image/jpeg");
  expect(ledger.changes()[0]?.state).toBe("confirmed");
});

test("sent again, a photo is byte for byte the same request", () => {
  const file = {
    field: "file",
    uri: PHOTO.uri,
    name: "receipt.jpg",
    type: PHOTO.type,
  };

  expect(multipartBody("c1", file, JPEG)).toEqual(
    multipartBody("c1", file, JPEG),
  );
});

test("a photo that is no longer on the phone needs attention", async () => {
  const { ledger } = await setUp({}, async () => {
    throw new Error("missing");
  });

  ledger.addChange("photo_receipt", PHOTO);
  await ledger.pull();

  expect(ledger.changes()[0]).toMatchObject({
    state: "needs_attention",
    problem: "The file is no longer on this device.",
  });
});

test("a photo is kept until the server has it, and no longer", async () => {
  let online = false;
  const { ledger } = await setUp({
    "/v1/evidence": () => {
      if (!online) throw new TypeError("Network request failed");
      return json({ id: "e1" }, 201);
    },
  });

  ledger.addChange("photo_receipt", PHOTO);
  await ledger.pull();
  expect(ledger.filesInUse()).toEqual([PHOTO.uri]);

  online = true;
  await ledger.pull();
  expect(ledger.filesInUse()).toEqual([]);
});
