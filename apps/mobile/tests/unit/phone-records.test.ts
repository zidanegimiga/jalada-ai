import { PhoneRecords } from "@/features/ledger/phone-records";

import { MemoryStorage, nodeCrypto } from "../support/fakes";
import { NodeDatabases } from "../support/node-databases";

const ID = "6f1c2b9e-4a7d-4e2b-9c1f-2d3e4f5a6b7c";
const KEY_NAME = `jalada.records-key.${ID}`;

function setUp(databases = new NodeDatabases()) {
  const storage = new MemoryStorage();
  const records = new PhoneRecords({ databases, storage, crypto: nodeCrypto });
  return { records, storage, databases };
}

describe("PhoneRecords", () => {
  it("makes a random key on first use and keeps it in secure storage", async () => {
    const { records, storage } = setUp();
    await records.prepare(ID);

    expect(storage.values.get(KEY_NAME)).toMatch(/^[0-9a-f]{64}$/);
  });

  it("opens the same records again with the saved key", async () => {
    const { records, storage, databases } = setUp();
    await records.prepare(ID);
    records.open(ID).changes.add({
      id: "c1",
      kind: "pasted_message",
      payload: { text: "Confirmed. Ksh100.00 paid to KAMAU SHOP." },
      summary: "Confirmed. Ksh100.00 paid to KAMAU SHOP.",
      createdAt: "2026-12-09T08:00:00.000Z",
    });

    const again = new PhoneRecords({ databases, storage, crypto: nodeCrypto });
    await again.prepare(ID);

    expect(again.open(ID).changes.unsent()).toBe(1);
  });

  it("will not open before the key is loaded", () => {
    const { records } = setUp();

    expect(() => records.open(ID)).toThrow(/not ready/);
  });

  it("refuses anything that is not an account id, since it names a file", async () => {
    const { records } = setUp();

    await expect(records.prepare("../other")).rejects.toThrow(
      "Not an account id.",
    );
  });

  it("keeps nothing where the database cannot be encrypted", async () => {
    const { records } = setUp(new NodeDatabases(false));
    await records.prepare(ID);

    expect(() => records.open(ID)).toThrow(/cannot encrypt records/);
  });

  it("starts afresh when a database is left without its key", async () => {
    const { records, databases } = setUp();
    databases.open(`records-${ID}.db`, "a".repeat(64));

    await records.prepare(ID);

    expect(records.open(ID).entries.count()).toBe(0);
  });

  it("deletes the database and its key on sign-out", async () => {
    const { records, storage, databases } = setUp();
    await records.prepare(ID);
    records.open(ID);

    await records.forget(ID);

    expect(databases.files.size).toBe(0);
    expect(storage.values.has(KEY_NAME)).toBe(false);
    expect(() => records.open(ID)).toThrow(/not ready/);
  });
});
